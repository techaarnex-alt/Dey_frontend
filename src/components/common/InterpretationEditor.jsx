import React, {useEffect, useId, useRef, useState} from 'react';
import {plainHtml, safeHtml} from '../../utils/interpretationHtml';
import './InterpretationEditor.css';

const asHtml = (value,format) => format === 'html' ? safeHtml(value) : plainHtml(value);
const FONTS = ['Arial','Verdana','Georgia','Tahoma','Times New Roman','Courier New','Calibri','Helvetica'];
const SIZES = [8,9,10,11,12,13,14,16,18,20,22,24,28,32,36,48];

// Everything that enters TinyMCE from outside (saved text, paste, HTML source)
// goes through safeHtml first, and so does everything that leaves it.
const options = (contentStyle,label) => ({
  skin:false, content_css:false, content_style:contentStyle,
  visual:false, promotion:false, branding:false, menubar:false, elementpath:false, contextmenu:false,
  plugins:'autoresize fullscreen link lists preview table wordcount',
  toolbar:'interpretationpreview | undo redo | blocks fontfamily fontsize | bold italic underline strikethrough subscript superscript | forecolor backcolor | '
    + 'alignleft aligncenter alignright alignjustify lineheight | bullist numlist outdent indent | table link hr removeformat | htmlsource fullscreen',
  toolbar_mode:'wrap',
  min_height:260, max_height:520, autoresize_bottom_margin:8,
  iframe_aria_text:label,
  block_formats:'Paragraph=p;Heading 1=h1;Heading 2=h2;Heading 3=h3;Heading 4=h4;Heading 5=h5;Heading 6=h6',
  font_family_formats:FONTS.map(font=>font+'='+font).join(';'),
  font_size_formats:SIZES.map(size=>size+'pt').join(' '),
  line_height_formats:'1 1.15 1.25 1.5 1.75 2',
  // Only styles accepted by the server sanitizer are produced.
  indentation:'1em', indent_use_margin:true,
  table_default_attributes:{}, table_default_styles:{width:'100%'}, table_sizing_mode:'relative',
  table_header_type:'cells', table_advtab:false, table_cell_advtab:false, table_row_advtab:false,
  table_appearance_options:false,
  table_toolbar:'tableinsertrowbefore tableinsertrowafter tabledeleterow | tableinsertcolbefore tableinsertcolafter tabledeletecol | '
    + 'tablemergecells tablesplitcells | tablerowheader tablecolheader | tabledelete',
  link_target_list:false, link_title:false, link_default_protocol:'https',
  link_assume_external_targets:'https', convert_urls:false, object_resizing:'table',
  paste_data_images:false, automatic_uploads:false, entity_encoding:'raw',
  paste_preprocess:(plugin,args)=>{ args.content = safeHtml(args.content); },
});

export default function InterpretationEditor({value='',contentFormat='plain',onChange,label='Interpretation Text',disabled=false,error}) {
  const id = useId();
  const target = useRef(null);
  const instance = useRef(null);
  const [state,setState] = useState('loading');
  const last = useRef({value,contentFormat});
  const latest = useRef({});
  latest.current = {value,contentFormat,onChange,disabled};

  useEffect(()=>{
    let cancelled = false, editor;
    import('./tinymceSetup').then(async ({default:tinymce,contentStyle})=>{
      if (cancelled) return;
      await tinymce.init({
        ...options(contentStyle,label), target:target.current,
        setup:ed=>{
          editor = ed;
          ed.ui.registry.addButton('interpretationpreview',{icon:'preview',text:'Preview',tooltip:'Preview',
            onAction:()=>ed.execCommand('mcePreview')});
          ed.ui.registry.addButton('htmlsource',{icon:'sourcecode',tooltip:'HTML source',onAction:()=>ed.windowManager.open({
            title:'HTML source', size:'large',
            body:{type:'panel',items:[{type:'textarea',name:'html',label:'Edit HTML'}]},
            initialData:{html:safeHtml(ed.getContent())},
            buttons:[{type:'cancel',text:'Cancel'},{type:'submit',text:'Apply HTML',buttonType:'primary'}],
            onSubmit:api=>{
              const html = safeHtml(api.getData().html);
              ed.focus();
              ed.undoManager.transact(()=>ed.setContent(html));
              api.close();
            }
          })});
          ed.on('init',()=>{
            if (cancelled) return;
            const now = latest.current;
            last.current = {value:now.value,contentFormat:now.contentFormat};
            ed.setContent(asHtml(now.value,now.contentFormat));
            ed.undoManager.clear(); ed.undoManager.add(); ed.setDirty(false);
            if (now.disabled) ed.mode.set('readonly');
            let shown = ed.getContent();
            const emit = ()=>{
              const raw = ed.getContent();
              if (raw === shown || ed.mode.isReadOnly()) return;
              shown = raw;
              const html = safeHtml(raw);
              last.current = {value:html,contentFormat:'html'};
              latest.current.onChange?.(html,'html');
            };
            ed.on('input change undo redo ExecCommand SetContent',event=>{ if (!event.fromParent) emit(); });
            instance.current = {ed,load:(next,format)=>{
              ed.setContent(asHtml(next,format),{fromParent:true});
              shown = ed.getContent();
              ed.undoManager.clear(); ed.undoManager.add();
            }};
            setState('ready');
          });
        },
      });
      if (cancelled) editor?.remove();
    }).catch(()=>{ if (!cancelled) setState('failed'); });
    return ()=>{ cancelled = true; instance.current = null; if (editor?.initialized) editor.remove(); };
  },[]);

  useEffect(()=>{
    if (state !== 'ready') return;
    instance.current?.ed.mode.set(disabled ? 'readonly' : 'design');
  },[state,disabled]);
  useEffect(()=>{
    if (state !== 'ready' || (value === last.current.value && contentFormat === last.current.contentFormat)) return;
    last.current = {value,contentFormat};
    instance.current?.load(value,contentFormat);
  },[state,value,contentFormat]);

  return <div className={'lis-editor'+(disabled?' lis-readonly':'')} aria-invalid={Boolean(error)}
    aria-describedby={error ? id+'-error' : undefined}>
    {state !== 'ready' && <div className="lis-editor-wait" role="status">
      {state === 'failed' ? 'Editor could not be loaded. Refresh the page and try again.' : 'Loading editor...'}
      <div className="interpretation-content" dangerouslySetInnerHTML={{__html:asHtml(value,contentFormat)}} />
    </div>}
    <div style={state === 'ready' ? undefined : {position:'absolute',visibility:'hidden',width:'100%',height:0,overflow:'hidden'}}>
      <textarea ref={target} aria-label={label} defaultValue="" tabIndex={-1} />
    </div>
    {error && <p id={id+'-error'} role="alert">{error}</p>}
  </div>;
}
