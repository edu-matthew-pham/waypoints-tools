// The words of a line of code, for colouring it: [[kind, text]], where kind is '' | 'keyword' | 'string' | 'number' |
// 'comment'. `inside` is what an unfinished piece of text or note ends with, carried from line to line. No DOM.
const WORDS = {
  python: new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield'.split(' ')),
  javascript: new Set('async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return super switch this throw true try typeof undefined var void while yield'.split(' ')),
};
const LONG = { python: /"""|'''/y, javascript: /\/\*|`/y }, NOTE = { python: /#.*/y, javascript: /\/\/.*/y };
const TEXT = /(["'])(?:\\.|(?!\1).)*\1?/y, NUMBER = /\d[\w.]*/y, WORD = /[A-Za-z_$][\w$]*/y, SPACE = /\s+/y;

export function colourLine(line, lang, inside = '') {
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
export function colourCode(code, lang) {
  let inside = '';
  return String(code ?? '').split('\n').map((line) => { const r = colourLine(line, lang, inside); inside = r.inside; return r.parts; });
}
