// Self-hosted TinyMCE 6 (MIT licence). Loaded only when an editor is opened.
// No cloud script, API key or CDN file is used.
import tinymce from 'tinymce/tinymce';
import 'tinymce/icons/default/icons';
import 'tinymce/themes/silver/theme';
import 'tinymce/models/dom/model';
import 'tinymce/plugins/autoresize/plugin';
import 'tinymce/plugins/fullscreen/plugin';
import 'tinymce/plugins/link/plugin';
import 'tinymce/plugins/lists/plugin';
import 'tinymce/plugins/preview/plugin';
import 'tinymce/plugins/table/plugin';
import 'tinymce/plugins/wordcount/plugin';
import 'tinymce/skins/ui/oxide/skin.min.css';
import contentUi from 'tinymce/skins/ui/oxide/content.min.css?inline';

// Escape inside a TinyMCE dialog or menu closes only that, not the application window behind it.
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && event.composedPath().some(node=>node.classList?.contains('tox'))) event.stopPropagation();
});

// Same look as .interpretation-content, so the editor and its preview match the report.
export const contentStyle = contentUi + `
body{font:14px/1.4 Arial,sans-serif;color:#1e293b;margin:12px;overflow-wrap:anywhere}
p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote{margin:0 0 .35em;line-height:inherit}
h1,h2,h3,h4,h5,h6{font-weight:bold}h1{font-size:1.6em}h2{font-size:1.4em}h3{font-size:1.2em}
ul,ol{padding-left:1.6em}a{color:#075985;text-decoration:underline}
table{border-collapse:collapse;table-layout:fixed;width:100%;margin:6px 0}
th,td{border:1px solid #cbd5e1;padding:6px 9px;vertical-align:top;text-align:left;overflow-wrap:anywhere}
th{background:#f8fafc;font-weight:bold}th p,td p{margin:0}`;
export default tinymce;
