// How-to scripts: show people how to use your app (Create › How-to; Matthew, 28 Dec 2026; plans/how-to-videos.md).
// A script is text saved in the app (project.howto). App Builder tries it, plays it in the app with a pointer and
// captions, and turns it into written steps. Recording it as a video comes next. Its steps are the ones a test uses
// (edu/behaviour-tests.js), so there's one way to write "Click SaveButton", plus captions and pointing:
//
//   Video: Record a delivery
//   Say: First, choose what came in.
//   - Choose "Oat milk" in ItemMenu
//   Say: Click Add to stock.
//   - Click AddButton
//   - Point to StockTable
//   Expect:
//   - The screen shows "24 added to Oat milk"
//
// An app can have several: each starts at a Video: line.
import { eventText } from '../core/event-text.js';
import { readStep, readExpect, runTest } from './behaviour-tests.js';

const NOT_HERE = { do: 'A how-to only shows what a person can do', sends: 'A how-to only shows what a person can do' };
const STEPS = 'Click X, Type "…" in X, Type "…" in X row 0 column, Choose "…" in X, Switch X on, Tick "…" in X, Click X row 0, Drag X to Y, Press Space, Wait 2 seconds, Point to X';

// { videos: [{ title, line, items, expect }], errors: [{ line, message }] }
// items, in order: { op: 'say', text, line } or a step { op, target, …, text, line }
export function parseHowto(text) {
  const videos = [], errors = [];
  let cur = null, part = 'steps';
  const start = (title, line) => { cur = { title, line, items: [], expect: [] }; videos.push(cur); part = 'steps'; };
  String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const l = raw.trim(), line = i + 1;
    let m;
    if (!l || l.startsWith('```')) return; // an AI chat's code block, pasted whole
    if (/^Video:/i.test(l)) { start(l.replace(/^Video:\s*/i, '') || 'My how-to', line); return; }
    if (!cur) start('My how-to', line);
    if (/^Say:/i.test(l)) {
      const words = l.replace(/^Say:\s*/i, '');
      if (!words) errors.push({ line, message: 'Say: needs some words after it' });
      else if (part === 'expect') errors.push({ line, message: 'Expect: goes last, after every caption and step' });
      else cur.items.push({ op: 'say', text: words, line });
      return;
    }
    if (/^Expect:?$/i.test(l)) { part = 'expect'; return; }
    if (!l.startsWith('- ')) { errors.push({ line, message: `I can't read "${l}". Captions start with Say: and steps start with "- "` }); return; }
    const body = l.slice(2).trim();
    if (part === 'expect') { cur.expect.push({ ...readExpect(body), line }); return; }
    if ((m = body.match(/^point (?:to|at) (\w+)(?: copy (\d+))?$/i))) { cur.items.push({ op: 'point', target: m[1], copy: +(m[2] || 0), text: body, line }); return; }
    const step = readStep(body);
    if (!step) errors.push({ line, message: `I don't know the step "${body}". Steps: ${STEPS}` });
    else if (NOT_HERE[step.op]) errors.push({ line, message: `${NOT_HERE[step.op]}, so "${body}" can't go in one` });
    else cur.items.push({ ...step, line });
  });
  return { videos, errors };
}

const kindsOf = (project) => { const m = new Map(); for (const s of project?.screens || []) for (const o of s.objects || []) if (!m.has(o.name)) m.set(o.name, o); return m; };
// Try one video in a fresh copy of the app, as a test runs: [{ line, message }], empty when every step works
export function tryVideo(project, video) {
  const { howto, tests, ...app } = project;
  const steps = video.items.filter((x) => x.op !== 'say'), kinds = kindsOf(app), out = [];
  for (const s of steps) for (const n of [s.target, s.to]) if (n && !kinds.has(n)) out.push({ line: s.line, message: `There's nothing called ${n} in this app` });
  if (out.length) return out;
  const run = runTest(app, { name: video.title, steps: steps.map((s) => ({ ...s, strict: true })), expect: video.expect });
  run.steps.forEach((s, i) => { if (s.error) out.push({ line: steps[i].line, message: s.error }); });
  if (run.error) out.push({ line: video.line, message: run.error });
  if (!out.length) run.expect.forEach((e, i) => { if (!e.pass) out.push({ line: video.expect[i].line, message: `At the end: ${e.message}` }); });
  return out;
}

// Read and try the whole script: { videos, problems: [{ line, message }] in line order }
export function checkHowto(project, text = project?.howto) {
  const { videos, errors } = parseHowto(text);
  const problems = [...errors];
  for (const v of videos) problems.push(...tryVideo(project, v));
  return { videos, problems: problems.sort((a, b) => a.line - b.line) };
}
export const problemsForAi = (problems) => ['The script has these problems. Please send the whole script again, corrected, in one code block.', ...problems.map((p) => `- Line ${p.line}: ${p.message}`)].join('\n');

// ---------- in words for people ----------
const curly = (s) => `“${String(s).trim()}”`;
const spaced = (n) => n.replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase();
const KIND_WORDS = { dropdown: 'menu', input: 'box', toggle: 'switch', ticklist: 'list', repeater: 'cards', text: 'text', image: 'picture', button: 'button' };
// What someone using the app would call it: the words on it, else its name in plain words (StockTable: the stock table)
export function seenName(project, name) {
  const obj = kindsOf(project).get(name), i = obj?.instances?.[0];
  const words = ['input', 'ticklist'].includes(obj?.kind) ? i?.label : ['button', 'toggle'].includes(obj?.kind) ? i?.text : '';
  if (words && /[\p{L}\p{N}]/u.test(words)) return curly(words);
  const plain = spaced(name), kind = KIND_WORDS[obj?.kind];
  return `the ${plain}${kind && !/(menu|box|switch|list|cards|text|picture|image|button|table|input)\d*$/.test(plain) ? ' ' + kind : ''}`;
}
const KEYS = { ' ': 'the Space bar', ArrowUp: 'the up arrow', ArrowDown: 'the down arrow', ArrowLeft: 'the left arrow', ArrowRight: 'the right arrow' };
// A step as an instruction, or '' for one that isn't something to do (Wait, Point to)
export function stepWords(project, s) {
  const it = s.target ? seenName(project, s.target) : '';
  const which = s.copy !== undefined && s.copy > 0 ? ` number ${s.copy + 1}` : '';
  if (s.op === 'click') return `Click ${it}${which}${s.times > 1 ? ` ${s.times} times` : ''}.`;
  if (s.op === 'row') return `Click row ${s.index + 1} in ${it}.`; // people count from 1
  if (s.op === 'type') return s.value === '' ? `Clear ${it}.` : `Type ${curly(s.value)} in ${it}.`;
  if (s.op === 'choose') return `Choose ${curly(s.value)} in ${it}.`;
  if (s.op === 'switch') return `Turn ${it} ${s.value ? 'on' : 'off'}.`;
  if (s.op === 'tick') return `${s.value.on ? 'Tick' : 'Untick'} ${curly(s.value.option)} in ${it}.`;
  if (s.op === 'drag') return `Drag ${it} to ${seenName(project, s.to)}.`;
  if (s.op === 'press') return `Press ${KEYS[s.key] || s.key}.`;
  if (s.op === 'reopen') return 'Close the app and open it again.';
  return '';
}
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
// "Press Add a song" already tells people to click “Add a song”, and "Tap Tue 9 Feb" says which row better than its number does
function toldBy(caption, s, words) {
  if (!/^(press|tap|click|choose|pick|select|tick) /i.test(caption)) return false;
  const named = words.match(/“(.+?)”/)?.[1];
  return s.op === 'row' ? /^tap /i.test(caption) : ['click', 'choose', 'tick'].includes(s.op) && !(s.copy > 0) && !(s.times > 1) && !!named && ` ${plain(caption)} `.includes(` ${plain(named)} `);
}
// The video as written steps, one per caption: ["First, choose what came in. Choose “Oat milk” in the item menu.", …]
export function writtenSteps(project, video) {
  const out = [];
  for (const s of video.items) {
    if (s.op === 'say') { out.push([s.text]); continue; }
    const words = stepWords(project, s);
    if (!words) continue;
    if (!out.length) out.push([]);
    const at = out[out.length - 1];
    if (!at.some((w) => plain(w) === plain(words) || toldBy(w, s, words))) at.push(words); // the caption already says it
  }
  return out.map((x) => x.map((w) => (/[.!?…]$/.test(w) ? w : w + '.')).join(' '));
}
export const writtenText = (project, video) => [video.title, ...writtenSteps(project, video).map((s, i) => `${i + 1}. ${s}`)].join('\n');

// ---------- getting a script ----------
// Clicks that aren't steps: into something the user then types or chooses in, or on something no event listens to
const OWN_STEP = new Set(['input', 'dropdown', 'toggle', 'ticklist', 'slider', 'tabs', 'menu', 'table', 'list', 'gallery', 'container', 'chart', 'drawing', 'photo', 'recorder', 'sound', 'video', 'embed', 'grid', 'piano']);
export function worthKeeping(project, line, inst) {
  if (!inst || !/^Click \w+(?: copy \d+)?$/.test(line) || inst.kind === 'button') return true;
  const heard = new Set(), names = kindsOf(project);
  const walk = (evs) => { for (const e of evs || []) { for (const c of e.conds || []) if (c.type === 'onClicked') heard.add(c.target); walk(e.children); } };
  for (const s of project.screens || []) walk(s.events);
  walk(project.allScreens?.events);
  if (heard.has(inst.object)) return true;
  return !OWN_STEP.has(inst.kind) && [...heard].some((n) => !names.has(n)); // a group is clicked: it may be in it
}
// Steps from using the app once, as a script with a plain caption for each, to be reworded
export function draftScript(project, steps, title = 'My how-to') {
  return [`Video: ${title}`, '', ...steps.flatMap((line) => { const s = readStep(line), words = s && stepWords(project, s); return [...(words ? [`Say: ${words}`] : []), '- ' + line]; })].join('\n');
}

// A prompt for the maker's own AI chat. Like Edit this app's, it carries the whole app as event text, so the chat
// knows what each button does.
export function howtoPrompt(project, { goal = '', script = '' } = {}) {
  const { howto, tests, ...app } = project;
  return `Write the script for a short how-to that shows people how to use my app. App Builder will play it in the app, with your captions under it.

What it should show: ${goal.trim() || 'the main thing people do in this app, from start to finish'}

How to write it
- The first line is \`Video:\` and a short title.
- \`Say:\` lines are captions. Put one before the steps it goes with. Keep each to 15 words or fewer, in plain words. Say what people see on the screen (the words on a button), never the object names.
- Lines that start with "- " are steps. Use only these, with the object names from the app:
  - \`- Click SaveButton\`
  - \`- Type "text" in NameInput\`
  - \`- Choose "option" in KindMenu\` (use an option it really has)
  - \`- Switch DarkToggle on\` (or off)
  - \`- Tick "option" in ThingsTicks\`
  - \`- Click SongTable row 0\` (rows count from 0)
  - \`- Drag Card to Box\`
  - \`- Press Space\`
  - \`- Wait 2 seconds\` (only for a timer in the app)
  - \`- Point to TotalText\` (shows something without clicking it)
- The app starts fresh, on its first screen.
- Finish with \`Expect:\` and one line for what should be there at the end: \`- The screen shows "words"\`.
- Aim for 3 to 6 captions. Use made-up details, never a real person's.
- Reply with the script only, in one code block.

${script.trim() ? `The script so far, to improve\n\`\`\`\n${script.trim()}\n\`\`\`\n\n` : ''}My app, as App Builder event text
\`\`\`
${eventText(app).trimEnd()}
\`\`\``;
}

// ---------- playing it: how long each part takes (ms) ----------
const readTime = (t) => Math.max(1700, 700 + t.split(/\s+/).length * 260);
export function timeOf(s) {
  if (s.op === 'say') return readTime(s.text);
  if (s.op === 'type') return 1500 + Math.min(4000, s.value.length * TYPE_MS);
  if (s.op === 'wait') return s.seconds * 1000;
  if (s.op === 'choose' || s.op === 'drag') return 2500;
  return 1500 + ((s.times || 1) - 1) * 350;
}
export const TYPE_MS = 120;
