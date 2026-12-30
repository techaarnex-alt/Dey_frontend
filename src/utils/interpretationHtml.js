import createDOMPurify from 'dompurify';

const tags = 'p div span br hr h1 h2 h3 h4 h5 h6 strong b em i s strike u sub sup mark a ol ul li blockquote table thead tbody tfoot tr th td colgroup col caption'.split(' ');
// Keep this allowlist aligned with the authoritative server sanitizer. In
// particular, numeric CSS values must not be able to escape the printable area.
const color = /^(?:#[0-9a-f]{3,8}|[a-z]{3,18}|rgba?\([\d., %]+\))$/i;
const styles = {
  color, 'background-color':color,
  'font-family':/^["']?(Arial|Verdana|Georgia|Tahoma|Times New Roman|Courier New|Calibri|Helvetica|sans-serif|serif|monospace)["']?$/i,
  'font-size':/^(?:[89]|[1-3]\d|4[0-8])(?:px|pt)$/,
  'text-align':/^(left|center|right|justify|start|end)$/,
  'line-height':/^(1|1\.15|1\.25|1\.5|1\.75|2)$/,
  'margin-left':/^[1-6]em$/, 'font-weight':/^(bold|[5-9]00)$/,
  'font-style':/^italic$/, 'text-decoration':/^(underline|line-through)$/,
  border:/^[0-4]px (solid|dashed|dotted) (?:#[a-f0-9]{3,8}|[a-z]+|rgb\([\d, ]+\))$/i,
  width:/^(?:\d{1,3}(?:\.\d{1,5})?%|\d{1,4}px)$/,
};
let purifier;
export function safeHtml(value) {
  if (!purifier) {
    purifier = createDOMPurify(window);
    purifier.addHook('uponSanitizeAttribute', (node, attr) => {
      if (attr.attrName === 'href' && !/^(https?:\/\/|mailto:)/i.test(attr.attrValue)) attr.keepAttr = false;
      if (attr.attrName === 'style') {
        attr.attrValue = attr.attrValue.split(';').filter(pair => {
          const [key, val = ''] = pair.split(':').map(s => s.trim());
          return (key !== 'width' || /^(TABLE|TD|TH|COL)$/.test(node.nodeName)) && styles[key]?.test(val);
        }).join(';');
      }
    });
  }
  const fragment = purifier.sanitize(value || '', {ALLOWED_TAGS: tags,
    ALLOWED_ATTR: ['href','style','rowspan','colspan','colwidth','scope','start','span'],
    ALLOW_DATA_ATTR:false, ALLOW_ARIA_ATTR:false, RETURN_DOM_FRAGMENT:true});
  const div = document.createElement('div');
  div.append(fragment);
  div.querySelectorAll('table').forEach(table => {
    if (!table.textContent.replace(/[\s\u200b-\u200d\ufeff]/g,'')) table.remove();
  });
  return div.innerHTML;
}
export function plainHtml(text) {
  const p = document.createElement('p');
  p.textContent = text ?? '';
  return '<p>' + p.innerHTML.replace(/\r?\n/g,'<br>') + '</p>';
}
