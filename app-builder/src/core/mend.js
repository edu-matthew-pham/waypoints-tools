// Small slips in an AI's event text, put right (29 Dec 2026, Matthew: "rather than making AI flawless, small auto repairs").
// readEventText stays strict. This sits in front of it for the windows where an app is pasted:
//
//   readAndMend(text) -> what readEventText gives, and
//     text    the event text with the slips put right: line numbers are for this one
//     mended  [{ line, was, now, message, more }]   what was changed. more: how many other lines changed with it
//     errors  as before; an error may have maybe: { message, text }: a likely change to offer, never made without asking
//
// The rules it keeps to:
//   1. An app that reads and works is never touched: only a line with something wrong is looked at.
//   2. A slip is put right only when it can mean one thing. If it could mean two, or it's a guess, it's offered (maybe).
//   3. Every change is tried: it stays only if that problem goes and no new one comes.
//   4. Every change is shown.
// Slips come from real replies (tests/evals), so a new kind belongs here once an AI has made it. No DOM in here.
import { CONDITIONS } from './catalog.js';
import { readEventText } from './event-text-read.js';
import { lookOver } from './look-over.js';
import { COMPONENTS } from './components.js';
import { afterBrace } from '../../../event-core/expr.js';

const LONGEST = 1500, MOST = 300; // milliseconds and readings, so a very broken app can't hold the window up
const HEAD = /^\s*(#{2,})\s*(.*)$/, SECTION = /^#\s/, QUOTES = '"“”';
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

// ---- a line's formulas, without its words ----

// fn(code, inWords) over the parts of a line that are worked out: outside "text", and inside { } in it
export function inFormulas(src, fn, inWords = false) {
  let out = '', from = 0, i = 0;
  while (i < src.length) {
    if (!QUOTES.includes(src[i])) { i++; continue; }
    out += fn(src.slice(from, i), inWords);
    let j = i + 1, words = src[i];
    while (j < src.length && !QUOTES.includes(src[j])) {
      if (src[j] === '\\' && j + 1 < src.length) { words += src.slice(j, j + 2); j += 2; continue; }
      if (src[j] === '{' && src[j + 1] === '{') { words += '{{'; j += 2; continue; }
      const end = src[j] === '{' ? afterBrace(src, j) : -1;
      if (end > 0) { words += `{${inFormulas(src.slice(j + 1, end - 1), fn, true)}}`; j = end; continue; }
      words += src[j++];
    }
    if (j < src.length) words += src[j++];
    out += words; from = i = j;
  }
  return out + fn(src.slice(from), inWords);
}

const swapName = (line, from, to) => inFormulas(line, (code) => code.replace(new RegExp(`(?<![\\w])${from}(?!\\w)`, 'g'), to));

// 'words' -> "words". In an object's own words the quote marks inside { } are written \"
const straightQuotes = (line, ofObject) => inFormulas(line, (code, inWords) => code.replace(/(^|[^\w'])'([^'"{}]*)'(?!\w)/g, (m, before, words) => { const q = inWords && ofObject ? '\\"' : '"'; return `${before}${q}${words}${q}`; }));

// Where the bracket opened just before `from` closes, and what's between, split at its own commas. null if it never closes
function between(src, from) {
  const parts = []; let depth = 0, quote = false, start = from;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (QUOTES.includes(c)) quote = !quote;
    if (quote) continue;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (!depth) return { parts: [...parts, src.slice(start, i)], end: i }; depth--; }
    else if (c === ',' && !depth) { parts.push(src.slice(start, i)); start = i + 1; }
  }
  return null;
}

// HoursFor(start = a, finish = b) in a formula -> HoursFor(a, b), when every value is named once
function valuesInOrder(line, functions) {
  let out = line;
  for (const f of functions) {
    const call = new RegExp(`(?<![\\w.])${f.name}\\(`, 'g');
    for (let m, n = 0; n < 20 && (m = call.exec(out)); n++) {
      const inside = between(out, m.index + m[0].length);
      if (!inside) break;
      const given = inside.parts.map((p) => p.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.*?)\s*$/s));
      if (given.some((g) => !g) || given.length !== f.params.length || !f.params.every((p) => given.some((g) => g[1] === p))) continue;
      out = `${out.slice(0, m.index)}${f.name}(${f.params.map((p) => given.find((g) => g[1] === p)[2]).join(', ')})${out.slice(inside.end + 1)}`;
      call.lastIndex = m.index + 1;
    }
  }
  return out;
}

// "Total: " + total -> "Total: " & total. + only adds numbers, so with words beside it, it can only have been meant to join
export function joinWords(line) {
  const at = [], isWords = (s) => !s.trim() || Number.isNaN(Number(s));
  const seen = [{ words: false, plus: [] }]; // one for each bracket that's open: is there "text" in this sum yet, and its + signs
  const top = () => seen.at(-1), done = () => { const g = top(); if (g.words) at.push(...g.plus.filter((p) => p.last)); g.words = false; g.plus = []; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i], g = top();
    if (QUOTES.includes(c)) {
      let j = i + 1;
      while (j < line.length && !QUOTES.includes(line[j])) { const end = line[j] === '{' && line[j + 1] !== '{' ? afterBrace(line, j) : -1; j = end > 0 ? end : j + 1; }
      if (isWords(line.slice(i + 1, j))) { if (!g.words && g.plus.length) g.plus.at(-1).last = true; g.words = true; }
      i = j;
    } else if (c === '+' && line[i + 1] !== '=') g.plus.push({ i, last: g.words });
    else if ('(['.includes(c)) seen.push({ words: false, plus: [] });
    else if (')]'.includes(c)) { done(); if (seen.length > 1) seen.pop(); }
    else if (',=<>&:'.includes(c) || / (and|or) /.test(line.slice(i, i + 5))) { if (c !== '&') done(); }
  }
  while (seen.length) { done(); seen.pop(); }
  let out = line;
  for (const { i } of at) out = `${out.slice(0, i)}&${out.slice(i + 1)}`;
  return out;
}

// ---- the lines about a line ----

const depthOf = (line) => HEAD.exec(line ?? '')?.[1].length ?? 0;
const isAction = (line) => /^\s*-\s*\S/.test(line ?? '');
const isHeading = (line) => /^\s*#/.test(line ?? '') || /^\s*-\s*(#{2,}|(if|else|for each)\b)/i.test(line ?? ''); // or one written as an action
const indent = (line) => line.match(/^\s*/)[0].replace(/\t/g, '  ').length;
const run = (lines, i, goes) => { const out = []; for (let k = i; k < lines.length && goes(lines[k]); k++) out.push(k); return out; };

// This heading and the ones after it that go as deep, each moved out by `by`
function movedOut(lines, i, by) {
  const from = depthOf(lines[i]), edits = [];
  for (let k = i; k < lines.length && !SECTION.test(lines[k]); k++) {
    const d = depthOf(lines[k]);
    if (d && d < from) break;
    if (d) edits.push([k, lines[k].replace(/#{2,}/, (h) => h.slice(by))]);
  }
  return edits;
}

// An action that should have been a heading. The actions under it become its own, so it's only sure when it's plain which
// those are: there's one, or they're set in. Actions after the set-in ones go back to the event they were in (Always).
function asHeading(lines, i, head) {
  const under = run(lines, i + 1, (l) => isAction(l) && !isHeading(l)), edits = [[i, head]];
  const next = run(lines, i + 1, (l) => !l.trim()).length + i + 1;
  if (!under.length) return depthOf(lines[next]) > depthOf(head) ? { edits, sure: true } : null;
  const setIn = run(lines, i + 1, (l) => isAction(l) && !isHeading(l) && indent(l) > indent(lines[i])).length;
  if (under.length === 1 || setIn === under.length) return { edits, sure: true };
  if (setIn) return { edits: [...edits, [i + 1 + setIn, `${'#'.repeat(depthOf(head))} Always\n${lines[i + 1 + setIn]}`]], sure: true };
  return { edits, sure: false };
}

const eventsIn = (project) => { const out = [], each = (l) => { for (const e of l || []) { out.push(e); each(e.children); } }; for (const s of [project.allScreens, ...project.screens, ...project.functions]) each(s?.events); return out; };
const PLAIN = (c) => !CONDITIONS[c.type]?.trigger && !CONDITIONS[c.type]?.loop && c.type !== 'triggerOnce';

// ---- what a line that can't be read may have meant: [{ edits: [[line, now]], message, sure, loose }] ----
// loose: putting this right lets more of the app be read, so other lines' own slips may show for the first time

const TIDY = [
  [/^(\s*(?:-|#{2,})\s*)(\*\*|`)(.+)\2\s*$/, '$1$3', 'Took off the marks round this line'],
  [/^(\s*#{2,}\s*)(?:elif|elseif)\b/i, '$1Else if', 'It’s written Else if'],
  [/^(\s*#{2,}\s*)otherwise\b/i, '$1Else', 'It’s written Else'],
  [/^(\s*#{2,}\s*)(?:if|when|on)\s+(?=\S)/i, '$1', 'A heading starts with what happens, with no If or When in front'],
  [/^(\s*(?:-|#{2,}).*\S)\s*(?:\bthen)?\s*[:;]\s*$/i, '$1', 'Took off the mark at the end'],
];
const SIGNS = [[/&&/g, ' and '], [/\|\|/g, ' or '], [/===/g, '=='], [/!==/g, '!=']];

function ideas(e, lines, read) {
  const i = e.line - 1, line = lines[i] ?? '', out = [], { message } = e;
  const add = (edits, words, sure = true, more = {}) => { const real = edits.filter(([k, now]) => now !== lines[k]); if (real.length) out.push({ edits: real, message: words, sure, ...more }); };
  const change = (now, words, sure, more) => add([[i, now]], words, sure, more);

  // the shape of the text
  const section = line.match(/^\s*#+\s*(app|screen|function|code|all screens)\b\s*:?\s*(.*)$/i);
  if (section && !/^starts?\b/i.test(section[2]) && (section[2] || /^all/i.test(section[1]))) {
    const word = section[1].toLowerCase();
    change(`# ${word[0].toUpperCase()}${word.slice(1)}${section[2] ? ` ${section[2]}` : ''}`, 'A new part of the app starts with one #', true, { loose: true });
  }
  if (/^\s*[*•]\s+\S/.test(line)) add(lines.flatMap((l, k) => (/^\s*[*•]\s+\S/.test(l) ? [[k, l.replace(/[*•]\s+/, '- ')]] : [])), 'These lines start with -', true, { loose: 'shape' });
  if (/^\s*[–—+]\s+\S/.test(line)) change(line.replace(/[–—+]\s+/, '- '), 'This line starts with -', true, { loose: 'shape' });
  else if (/start with "- "/.test(message)) change(line.replace(/^(\s*)(?:\d+[.)]\s+)?/, '$1- '), 'This line starts with -');

  // headings
  const depth = depthOf(line);
  if (depth && /too many #/.test(message)) {
    let above = i - 1; while (above >= 0 && !depthOf(lines[above]) && !SECTION.test(lines[above])) above--;
    const by = depth - Math.max(1, depthOf(lines[above])) - 1;
    if (by > 0) add(movedOut(lines, i, by), `There ${by === 1 ? 'was one #' : `were ${by} #s`} too many`);
  }
  if (depth > 2 && /^Else needs an event above/.test(message)) { // ## open == true, its actions, then ### Else: the Else can only be the other half of it
    let above = i - 1; while (above >= 0 && !depthOf(lines[above]) && !SECTION.test(lines[above])) above--;
    const id = Object.keys(read.lines).find((k) => read.lines[k].line === above + 1), owner = eventsIn(read.project).find((ev) => ev.id === id);
    if (depthOf(lines[above]) === depth - 1 && owner?.conds.length && owner.conds.every(PLAIN)) add(movedOut(lines, i, 1), 'This Else goes with the event above it, so it has the same number of #');
  }
  if (depth === 2 && /start it with \/\//.test(message)) {
    const words = HEAD.exec(line)[2], next = lines.slice(i + 1).find((l) => l.trim()) ?? '#', known = new Set([...eventNames(read.project)]);
    if (words.split(/\s+/).length > 3 && !/[=<>(){}"\[\]]|\w\.\w/.test(words) && !words.split(/[^\w]+/).some((w) => known.has(w)) && /^(#{1,2}\s|\/\/)/.test(next)) change(`// ${words}`, 'This is a note, so it starts with //');
  }
  const dashed = line.match(/^\s*-\s*(#{2,}\s*\S.*)$/);
  const told = message.match(/^Write this as (#+ .+?),(?: with no If and)? without the -\./);
  if (dashed || told) {
    const how = asHeading(lines, i, dashed ? dashed[1] : told[1]);
    if (how) add(how.edits, how.sure ? `This is a heading, so it has # and no -${how.edits.length > 1 ? '. What comes after its own actions is under Always, so it still runs' : ''}` : 'This may be a heading. If so, every action down to the next heading belongs to it', how.sure);
  }

  // what's in the line
  const quoted = message.match(/^(?:.*: )?Put quote marks round it: "(.+)"$/);
  if (quoted) change(line.replace(new RegExp(`(?<![\\w"])${quoted[1]}(?![\\w"])`), () => `"${quoted[1]}"`), 'A name like this goes in quote marks');
  const plain = /^Put text in quotes/.test(message) && line.match(/^(\s*-\s*variable\s+\w+\s*=\s*)([A-Za-z][\w ]*?)(\s*(?:\(remembered\))?\s*)$/i);
  if (plain) change(`${plain[1]}${/^(true|false)$/i.test(plain[2]) ? plain[2].toLowerCase() : `"${plain[2]}"`}${plain[3]}`, /^(true|false)$/i.test(plain[2]) ? 'It’s written in small letters' : 'Words go in quote marks');
  const ofObject = !!Object.values(read.lines).length && /^\s*-\s*[A-Za-z_]\w*\s*:\s*[a-z]/i.test(line);
  const inOrder = valuesInOrder(line, read.project.functions);
  change(inOrder, 'Inside a sum, a function is given its values in order, without their names');
  change(straightQuotes(line, ofObject), 'Words go in double quote marks');
  change(straightQuotes(inOrder, ofObject), 'Words go in double quote marks, and a function is given its values without their names');
  for (const [re, now, words] of TIDY) change(line.replace(re, now), words);
  change(TIDY.reduce((l, [re, now]) => l.replace(re, now), line), 'Took off the extra marks and words');
  change(inFormulas(line, (code) => SIGNS.reduce((c, [re, now]) => c.replace(re, now), code)).replace(/(\S) {2,}/g, '$1 '), 'It’s written and, or, == and !=');
  const step = line.match(/^(\s*-\s*[A-Za-z_][\w.\[\]]*?)\s*(\+\+|--)\s*;?\s*$/);
  if (step) change(`${step[1]} ${step[2][0]}= 1`, 'It’s written with += or -=');

  // names: other capitals are a slip, but another spelling may be another thing, so that's asked
  const small = message.match(/Use (?:\w+)?\.(\w+)(?: \(small letters\))?, not (?:\w+)?\.(\w+)/), near = message.match(/"([A-Za-z_]\w*)"[^"]*Did you mean ([A-Za-z_]\w*)\?/);
  if (small) change(swapName(line, small[2], small[1]), `It’s called ${small[1]}`);
  if (near) { const same = near[1].toLowerCase() === near[2].toLowerCase(); change(swapName(line, near[1], near[2]), same ? `It’s called ${near[2]}` : `There’s no ${near[1]}. Did you mean ${near[2]}?`, same); }

  // Table.shows = songs, when songs is what it shows already: it does nothing
  const shows = line.match(/^\s*-\s*([A-Za-z_]\w*)\.shows\s*=\s*([A-Za-z_]\w*)\s*$/);
  if (shows) {
    const from = read.project.screens.flatMap((s) => s.objects).filter((o) => o.name === shows[1]).flatMap((o) => o.instances.map((c) => c.source));
    const others = lines.map((l) => l.match(new RegExp(`^\\s*-\\s*${shows[1]}\\.shows\\s*=\\s*(.*?)\\s*$`))?.[1]).filter(Boolean);
    if (from.length && from.every((s) => s === shows[2]) && others.every((s) => s === shows[2])) change('', `Took this line out: ${shows[1]} already shows ${shows[2]}`);
  }
  return out;
}
const eventNames = (project) => [...project.variables, ...project.functions, ...project.screens.flatMap((s) => s.objects)].map((x) => x.name);

// ---- lines that can be read, but can't work ----

const KINDS = Object.values(COMPONENTS).map((c) => c.label.toLowerCase());
function cantWork(lines, read) {
  const out = [], one = (i, now, message) => { if (now !== lines[i]) out.push({ edits: [[i, now]], message, sure: true }); };
  for (const p of lookOver(read.project)) {
    const at = read.lines[p.eventId ?? p.objectId]?.line - 1;
    if (!p.mend || !(at >= 0)) continue;
    const [from, to, message] = p.mend;
    const k = lines.findIndex((l, n) => n >= at && l.includes(from) && (p.objectId ? n === at : !lines.slice(at + 1, n + 1).some((x) => /^\s*#/.test(x))));
    if (k >= 0) one(k, lines[k].replace(from, () => to), message);
  }
  let part = '', events = false;
  lines.forEach((l, i) => {
    if (SECTION.test(l)) { part = l.replace(/^#\s*/, '').split(/[\s(]/)[0].toLowerCase(); events = part === 'function' || part === 'all'; return; }
    if (part === 'code' || part === 'app' || !part) return;
    if (/^\s*(#{2,}|\/\/)/.test(l)) events = true;
    if (/^\s*\/\//.test(l)) return;
    if (events && l.includes('+')) one(i, joinWords(l), 'To join words together it’s &. A + only adds numbers');
    else { // an object's own words in single quote marks: people would see the marks
      const m = l.match(/^(\s*-\s*[A-Za-z_]\w*\s*:\s*)([a-z ]+?)(\s+)'([^'"]*)'(?=\s*(;|$))/i);
      if (m && KINDS.includes(m[2].toLowerCase())) one(i, `${m[1]}${m[2]}${m[3]}"${m[4]}"${l.slice(m[0].length)}`, 'Words go in double quote marks');
    }
  });
  return out;
}

// ---- trying them ----

const bare = (s) => String(s ?? '').replace(/#+/g, '').replace(/^[\s\-*•]+/, '').trim();
const faults = (read) => (read.errors.length ? read.errors.map((e) => `${bare(e.text)}|${bare(e.message)}`) : lookOver(read.project).map((p) => `${p.objectId?.split('\0')[1] ?? ''}|${bare(p.message)}`));
// is `now` only what's left of `was`? The same faults, with at least one gone
function better(was, now, loose) {
  if (now.errors.length > was.errors.length || (!was.errors.length && now.errors.length)) return false;
  if (loose === 'shape') return true; // sure whatever else the line says
  if (loose) return now.errors.length < was.errors.length;
  if (was.errors.length && !now.errors.length) return true;
  const left = faults(was);
  for (const f of faults(now)) { const k = left.indexOf(f); if (k < 0) return false; left.splice(k, 1); }
  return was.errors.length ? left.length > 0 : true;
}
const edited = (lines, edits) => { const out = [...lines]; for (const [k, now] of edits) out[k] = now; return out.join('\n'); };

export function readAndMend(source, { now = () => Date.now() } = {}) {
  let text = String(source ?? '').replace(/\r\n?/g, '\n'), read = readEventText(text), mended = [];
  const stopAt = now() + LONGEST; let tries = 0;
  const tryIt = (lines, idea) => { if (tries >= MOST || now() > stopAt) return null; tries++; const next = edited(lines, idea.edits), got = readEventText(next); return better(read, got, idea.loose) ? { text: next, read: got, idea } : null; };

  const keep = (lines, { text: next, read: got, idea }) => {
    for (const [k, line] of [...idea.edits].reverse()) { const extra = line.split('\n').length - 1; if (extra) for (const m of mended) if (m.line > k) m.line += extra; }
    const [k, line] = idea.edits[0], old = mended.find((m) => m.line === k + 1 && !m.more);
    if (old && idea.edits.length === 1) Object.assign(old, { now: line, message: old.message === idea.message ? old.message : `${old.message}. ${idea.message}` });
    else mended.push({ line: k + 1, was: lines[k], now: line.split('\n').at(-1), message: idea.message, more: idea.edits.length - 1 });
    text = next; read = got;
  };

  // each line that can't be read, until none of them can be put right
  for (let again = read.errors.length > 0; again;) {
    again = false;
    const lines = text.split('\n');
    for (const e of read.errors) {
      const works = new Map();
      for (const idea of ideas(e, lines, read).filter((x) => x.sure)) { const got = tryIt(lines, idea); if (got && !works.has(got.text)) works.set(got.text, got); }
      if (works.size !== 1) continue; // none, or it could mean two things
      keep(lines, [...works.values()][0]); again = true;
      break;
    }
  }
  if (!read.errors.length) for (let n = 0, skip = new Set(); n < 200; n++) {
    const lines = text.split('\n'), idea = cantWork(lines, read).find((x) => !skip.has(JSON.stringify(x.edits)));
    if (!idea) break;
    const got = tryIt(lines, idea);
    if (got) keep(lines, got); else skip.add(JSON.stringify(idea.edits));
  }
  // what's left: a change worth offering
  const lines = text.split('\n');
  for (const e of read.errors) for (const idea of ideas(e, lines, read)) {
    const got = tryIt(lines, idea);
    if (!got) continue;
    e.maybe = { message: idea.message, now: idea.edits[0][1], text: got.text };
    break;
  }
  return { ...read, text, mended: mended.filter((m) => m.was !== m.now).sort((a, b) => a.line - b.line) };
}

// "I put right 2 small slips": the words over the list
export const saysMended = (mended) => `I put right ${plural(mended.length, 'small slip')}. Have a look, in case ${mended.length === 1 ? 'it was' : 'one was'} meant another way.`;
