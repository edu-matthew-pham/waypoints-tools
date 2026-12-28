// The words of a line of code, for colouring it: [[kind, text]], where kind is '' | 'keyword' | 'string' | 'number' |
// 'comment'. `inside` is what an unfinished piece of text or note ends with, carried from line to line. No DOM.
const WORDS = {
  python: new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield'.split(' ')),
  css: new Set(),
  javascript: new Set('async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return super switch this throw true try typeof undefined var void while yield'.split(' ')),
};
const LONG = { css: /\/\*/y, python: /"""|'''/y, javascript: /\/\*|`/y }, NOTE = { css: /(?!)/y, python: /#.*/y, javascript: /\/\/.*/y };
const TEXT = /(["'])(?:\\.|(?!\1).)*\1?/y, NUMBER = /\d[\w.]*/y, WORD = /[A-Za-z_$][\w$]*/y, SPACE = /\s+/y;

export function colourLine(line, lang, inside = '') {
  if (lang === 'html') return htmlLine(line, inside);
  const out = [];
  let at = 0;
  const take = (re) => { re.lastIndex = at; return re.exec(line)?.[0]; };
  const add = (kind, text) => { out.push([kind, text]); at += text.length; };
  const rest = (end) => { // up to where the long piece ends
    const kind = end === '*/' ? 'comment' : 'string', stop = line.indexOf(end, at);
    if (stop < 0) { inside = end; add(kind, line.slice(at)); } else { inside = ''; add(kind, line.slice(at, stop + end.length)); }
  };
  if (inside && line) rest(inside);
  while (at < line.length) {
    let t;
    if ((t = take(SPACE))) add('', t);
    else if ((t = take(NOTE[lang]))) add('comment', t);
    else if ((t = take(LONG[lang]))) { const kind = t === '/*' ? 'comment' : 'string'; add(kind, t); if (at < line.length) rest(t === '/*' ? '*/' : t); else inside = t === '/*' ? '*/' : t; }
    else if ((t = take(TEXT))) add('string', t);
    else if ((t = take(NUMBER))) add('number', t);
    else if ((t = take(WORD))) add(WORDS[lang].has(t) ? 'keyword' : '', t);
    else add('', line[at]);
  }
  return { parts: out, inside };
}
// A page is in three languages. inside: '' (its words), '-->' (a note), 'in script' (between < and >), or 'script|' and
// 'style|', with what's unfinished in the JavaScript or CSS after the |
function htmlLine(line, inside) {
  const out = [];
  let at = 0;
  const add = (kind, text) => { if (text) out.push([kind, text]); at += text.length; };
  while (at < line.length) {
    const rest = line.slice(at), own = /^(script|style)\|(.*)$/.exec(inside);
    if (inside === '-->') { const end = rest.indexOf('-->'); add('comment', end < 0 ? rest : rest.slice(0, end + 3)); if (end >= 0) inside = ''; }
    else if (own) {
      const end = rest.search(new RegExp(`</${own[1]}`, 'i')), r = colourLine(end < 0 ? rest : rest.slice(0, end), own[1] === 'style' ? 'css' : 'javascript', own[2]);
      for (const [kind, text] of r.parts) add(kind, text);
      if (end < 0) inside = `${own[1]}|${r.inside}`; else { inside = 'in'; add('keyword', /^<\/\w+/.exec(line.slice(at))[0]); }
    } else if (inside.startsWith('in')) {
      const text = /^(?:"[^"]*"?|'[^']*'?)/.exec(rest), end = /^\/?>/.exec(rest);
      if (text) add('string', text[0]);
      else if (end) { add('keyword', end[0]); const [, name] = inside.split(' '); inside = name && end[0] === '>' ? `${name}|` : ''; }
      else add('', /^(?:[^"'/>]+|\/)/.exec(rest)[0]);
    } else if (rest.startsWith('<!--')) inside = '-->';
    else {
      const tag = /^<(\/?)([A-Za-z][\w-]*)/.exec(rest);
      if (tag) { add('keyword', tag[0]); inside = !tag[1] && /^(script|style)$/i.test(tag[2]) ? `in ${tag[2].toLowerCase()}` : 'in'; } else if (/^<!\w[^>]*>?/.test(rest)) add('comment', /^<!\w[^>]*>?/.exec(rest)[0]);
      else add('', /^<?[^<]*/.exec(rest)[0]);
    }
  }
  return { parts: out, inside };
}
export function colourCode(code, lang) {
  let inside = '';
  return String(code ?? '').split('\n').map((line) => { const r = colourLine(line, lang, inside); inside = r.inside; return r.parts; });
}
