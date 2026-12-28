// Code parts (the Code extension): one function written in Python or JavaScript, which events run like any other function.
//
//   project.codes = [{ id, name, lang: 'python' | 'javascript', code }]
//
// `code` holds a function with the part's own name, and anything else it needs. The function's first line says what it's
// given, so there's no second list of parameters to keep in step. Code runs beside the app, never inside it (../code-runner.js):
// it's given values and gives one back, so it can't touch the screen. That takes a moment, so its answer is used under
// "## OrderList finished", as OrderList.result. No DOM in here, and nothing here runs any code.
import { uid } from '../../../event-core/events.js';
import { allEvents, CALL } from '../../../event-core/events.js';
import { allSheets } from '../../../event-core/functions.js';
import { highlight } from '../../../event-core/expr.js';

export const LANGS = {
  python: { name: 'Python', start: (n) => `def ${n}(number):\n    return number * 2\n`, first: (n, p) => `def ${n}(${p}):` },
  javascript: { name: 'JavaScript', start: (n) => `function ${n}(number) {\n  return number * 2;\n}\n`, first: (n, p) => `function ${n}(${p}) {` },
};
export const CODE_VALUES = ['result', 'problem', 'printed']; // OrderList.result
export const MAX_CODE = 100000; // characters in one part
const LANG_WORDS = { python: 'python', py: 'python', python3: 'python', javascript: 'javascript', js: 'javascript' };
export const langCalled = (word) => (Object.hasOwn(LANG_WORDS, String(word).toLowerCase()) ? LANG_WORDS[String(word).toLowerCase()] : null);

export const codesOf = (project) => project?.codes || [];
export const findCode = (project, name) => codesOf(project).find((c) => c.name === name);
export const codeById = (project, id) => codesOf(project).find((c) => c.id === id);

export function newCode(project, name, lang = 'python') {
  const code = { id: uid('c'), name, lang, code: LANGS[lang].start(name) };
  (project.codes ||= []).push(code);
  return code;
}

// Is this a whole piece of code? Used for the words between two brackets: what's inside text or deeper brackets isn't split
function pieces(src, from) {
  const out = []; let depth = 0, quote = '', start = from;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (!depth) { out.push(src.slice(start, i)); return out.map((x) => x.trim()).filter(Boolean); } depth--; }
    else if (c === ',' && !depth) { out.push(src.slice(start, i)); start = i + 1; }
  }
  return null; // the bracket never closes
}

const heads = (name, lang) => (lang === 'python' ? [new RegExp(`^(?:async[ \\t]+)?def[ \\t]+${name}[ \\t]*\\(`, 'm')]
  : [new RegExp(`^(?:async\\s+)?function\\s+${name}\\s*\\(`, 'm'), new RegExp(`^(?:const|let|var)\\s+${name}\\s*=\\s*(?:async\\s*)?(?:function\\s*\\w*\\s*)?\\(`, 'm')]);

// What the function is given: { params: [name], optional: [name] }, or { params: [], optional: [], problem } when it can't be read
export function signature({ name, lang, code }) {
  const src = String(code ?? ''), none = (problem) => ({ params: [], optional: [], problem });
  const m = heads(name, lang).map((re) => re.exec(src)).find(Boolean);
  if (!m) return none(`The code needs a function called ${name}, starting ${LANGS[lang].first(name, '')}`);
  const list = pieces(src, m.index + m[0].length);
  if (!list) return none(`The brackets after ${name} never close`);
  const params = [], optional = [];
  for (const p of list) {
    const x = p.replace(/\s*(?:#|\/\/).*$/gm, '').trim(), at = x.match(/^([A-Za-z_]\w*)\s*(?::[^=]*)?(=.*)?$/s);
    if (!x) continue;
    if (!at) return none(`${name} can only be given plain names, like ${LANGS[lang].first(name, 'stock, weeks')}`);
    if (params.includes(at[1])) return none(`${name} is given ${at[1]} twice`);
    params.push(at[1]); if (at[2]) optional.push(at[1]);
  }
  return { params, optional };
}

// The words in the code. A row it gives back has fields no table may have, so these count as fields when a formula is checked
export const codeWords = (project) => codesOf(project).flatMap((c) => c.code.match(/[A-Za-z_]\w*/g) || []);

const CODE_BLOCKS = new Set(['onCodeFinished', 'onCodeFailed', 'forEachResult']);
const eachValue = (it, cb) => { for (const [k, v] of Object.entries(it)) { if (typeof v === 'string') cb(it, k, v); else if (v && typeof v === 'object') for (const [j, x] of Object.entries(v)) if (typeof x === 'string') cb(v, j, x); } };
// Where a part is used, in words for a "still used by" note: ['Home', 'All screens']
export function codeUsers(project, name) {
  const out = new Set();
  for (const { events, where } of allSheets(project)) for (const ev of allEvents(events)) for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
    if ((it.type === CALL && it.fn === name) || (CODE_BLOCKS.has(it.type) && it.code === name)) out.add(where);
    eachValue(it, (o, k, v) => { if (highlight(v).some(([kind, t]) => kind === 'name' && t.startsWith(name + '.'))) out.add(where); });
  }
  return [...out];
}

export function renameCode(project, from, to) {
  const part = findCode(project, from);
  if (!part) return;
  part.name = to;
  part.code = part.code.replace(new RegExp(`(?<![\\w.])${from}(?=\\s*\\(|\\s*=)`, 'g'), to); // its first line, and where it calls itself
  for (const { events } of allSheets(project)) for (const ev of allEvents(events)) for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
    if (it.type === CALL && it.fn === from) it.fn = to;
    if (CODE_BLOCKS.has(it.type) && it.code === from) it.code = to;
    eachValue(it, (o, k, v) => { o[k] = highlight(v).map(([kind, t]) => (kind === 'name' && t.startsWith(from + '.') ? to + t.slice(from.length) : t)).join(''); });
  }
}

// A saved app's parts, made safe to use: anything that isn't one is dropped
export function cleanCodes(p) {
  if (p.codes === undefined) return;
  const seen = new Set((p.functions || []).map((f) => f?.name));
  p.codes = (Array.isArray(p.codes) ? p.codes : []).filter((c) => c && typeof c === 'object' && /^[A-Za-z_]\w*$/.test(c.name) && Object.hasOwn(LANGS, c.lang) && !seen.has(c.name) && seen.add(c.name))
    .map((c) => ({ id: String(c.id || uid('c')), name: c.name, lang: c.lang, code: String(c.code ?? '').replace(/\r\n?/g, '\n').slice(0, MAX_CODE) }));
  if (!p.codes.length) delete p.codes;
}

// ---- event text ----
//   # Code OrderList
//
//   ~~~python
//   def OrderList(stock, weeks):
//       …
//   ~~~
// ~~~ and not ```, because an answer from an AI chat often has the whole app inside ```. (``` is read here too.)
function fenced(code, lang) {
  const longest = Math.max(2, ...(code.match(/^~+/gm) || []).map((x) => x.length)), fence = '~'.repeat(longest + 1);
  return [fence + lang, ...code.replace(/\n+$/, '').split('\n'), fence];
}
export const codeLines = ({ name, lang, code }) => [`# Code ${name}`, '', ...fenced(code, lang)];
// a Code box's code, under its own line:  - AnswerBox: code box; x: 20; ...; checks: tests
export const codeBoxLines = (code, lang) => ['', ...fenced(code, lang).map((l) => l && '  ' + l), ''];
const FENCE = /^(\s*)(~{3,}|`{3,})\s*([\w+-]*)\s*$/, BOX = /^(\s*-\s*\w+\s*:\s*code box)(?!\s*["“])(\s*(?:;.*)?)$/i;
const HEAD = /^#\s+Code\s+(.+?)\s*$/i, SECTION = /^#\s+(?:App|Screen|Function|Code|All screens)\b/i;
// Takes the code out of the app's lines first, as code has lines of its own that start with # or -.
// -> { lines: the rest, parts: [{ name, lang, code, n, text, problem? }] }. lines: [{ n, text }]
export function takeCodes(lines) {
  const rest = [], parts = [], slips = [];
  const fenceAt = (i) => { while (i < lines.length && !lines[i].text.trim()) i++; const m = lines[i]?.text.match(FENCE); return m && { at: i, lead: m[1], mark: m[2], lang: m[3] }; };
  const inFence = (open) => {
    const end = lines.findIndex((l, j) => j > open.at && new RegExp(`^\\s*${open.mark[0]}{${open.mark.length},}\\s*$`).test(l.text));
    return { end, code: lines.slice(open.at + 1, end < 0 ? lines.length : end).map((l) => (l.text.startsWith(open.lead) ? l.text.slice(open.lead.length) : l.text)).join('\n').replace(/\s+$/, '') };
  };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].text.match(HEAD), box = !m && lines[i].text.match(BOX), under = box && fenceAt(i + 1);
    if (under) { // a Code box's code: put in its own line, as the text it starts with
      const { end, code } = inFence(under);
      const { lang } = under, said = lang ? langCalled(lang) : null;
      rest.push({ ...lines[i], text: `${box[1]} ${JSON.stringify(code)}${said && !/;\s*language\s*:/i.test(box[2]) ? `; language: ${said}` : ''}${box[2]}` });
      if (end < 0) slips.push({ n: lines[i].n, text: lines[i].text, problem: `The code in this Code box never ends. Put ${under.mark} on a line of its own after it` });
      else if (lang && !said) slips.push({ n: lines[under.at].n, text: lines[under.at].text, problem: `Code can be python or javascript, not ${lang}` });
      i = end < 0 ? lines.length : end;
      continue;
    }
    if (!m) { rest.push(lines[i]); continue; }
    const part = { name: m[1], lang: null, code: '', n: lines[i].n, text: lines[i].text };
    parts.push(part);
    const open = fenceAt(i + 1);
    if (!open) { // skipped to the next section, so one slip is one message
      part.problem = 'Put the code between ~~~python and ~~~, on lines of their own';
      while (i + 1 < lines.length && !SECTION.test(lines[i + 1].text)) i++;
      continue;
    }
    const { end, code } = inFence(open);
    part.lang = open.lang ? langCalled(open.lang) : /^\s*(?:async\s+)?def\s/m.test(code) ? 'python' : 'javascript';
    part.code = code + '\n';
    part.from = lines[open.at].n; // the line before the code's first
    if (end < 0) part.problem = `The code for ${part.name} never ends. Put ${open.mark} on a line of its own after it`;
    else if (!part.lang) part.problem = `Code can be python or javascript, not ${open.lang}`;
    i = end < 0 ? lines.length : end;
  }
  return { lines: rest, parts, slips };
}
