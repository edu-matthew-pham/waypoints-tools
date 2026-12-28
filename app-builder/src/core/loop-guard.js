// A page in a Code box shares the app's own thread in most browsers, so a loop that never ends would freeze the app. (Python
// and JavaScript run in a worker, which can simply be ended.) So each while, do and for in the page's scripts gets a look at
// the clock in its condition, and stops with a mistake that has the loop's line. Nothing else changes, and no line moves. No DOM.
export const LOOP_SECONDS = 1;
export const LOOP_CLOCK = `{let from=0,n=0;Object.defineProperty(window,"__wpLoop",{value:()=>{if(++n%50)return true;const now=performance.now();if(!from){from=now;setTimeout(()=>{from=0})}if(now-from>${LOOP_SECONDS * 1000})throw new Error("This loop was stopped after a second. Does it ever end?");return true}})}`;

const SKIP = /\/\/.*|\/\*[^]*?(?:\*\/|$)|"(?:\\[^]|[^"\\\n])*"?|'(?:\\[^]|[^'\\\n])*'?/y, REGEX = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/\w*/y, WORD = /[\w$]+/y, SPACE = /\s+/y;
const BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'await', 'yield']);

export function guardLoops(js) {
  const put = []; // [place, text]
  const open = []; // the brackets we're in: { kind, for?: true, semis, cond }
  let at = 0, last = '', loop = ''; // last: the token before; loop: a while or for whose ( comes next
  const match = (re) => { re.lastIndex = at; return re.exec(js)?.[0]; };
  const text = () => { // the words of a `…`, up to ${ or its end
    while (at < js.length) {
      if (js[at] === '\\') at += 2;
      else if (js[at] === '`') { at++; last = '`'; return; }
      else if (js[at] === '$' && js[at + 1] === '{') { at += 2; open.push({ kind: '${' }); last = '{'; return; }
      else at++;
    }
  };
  while (at < js.length) {
    let t;
    if ((t = match(SPACE))) { at += t.length; continue; }
    if ((t = match(SKIP))) { at += t.length; if (t[0] !== '/') last = '"'; continue; }
    if (js[at] === '`') { at++; text(); continue; }
    if (js[at] === '/' && (BEFORE_REGEX.has(last) || /^[^\w$)\]}"`]$/.test(last) || !last) && (t = match(REGEX))) { at += t.length; last = '"'; continue; }
    if ((t = match(WORD))) { loop = last !== '.' && (t === 'while' || t === 'for') ? t : t === 'await' ? loop : ''; at += t.length; last = t; continue; }
    const c = js[at++], inside = open.at(-1);
    if (c === '(' || c === '[' || c === '{') {
      if (c === '(' && loop === 'while') put.push([at, '__wpLoop(),']);
      open.push({ kind: c, for: c === '(' && loop === 'for', semis: 0 });
    } else if (c === ')' || c === ']' || c === '}') {
      open.pop();
      if (inside?.kind === '${' && c === '}') { text(); loop = ''; continue; }
    } else if (c === ';' && inside?.for) {
      inside.semis++;
      if (inside.semis === 1) put.push([at, /^(?:\s|\/\*[^]*?\*\/|\/\/.*)*;/.test(js.slice(at)) ? '__wpLoop()' : '__wpLoop(),']);
    }
    last = c; loop = '';
  }
  let out = '', from = 0;
  for (const [place, words] of put) { out += js.slice(from, place) + words; from = place; }
  return out + js.slice(from);
}
// the same for every script in a page
export const guardPage = (html) => html.replace(/(<!--[^]*?-->)|(<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>)([^]*?)(?=<\/script|$)/gi, (all, note, tag, attrs, js) => {
  const type = /\btype\s*=\s*["']?([^"'\s>]*)/i.exec(attrs || '')?.[1];
  return note || (type && !/javascript|^module$/i.test(type)) ? all : tag + guardLoops(js);
});
