// Guided tutorials, read straight from a Waypoints lesson (waypoints-tutorials content/<course>/<lesson>/lesson.md).
// The lesson stays the one source: the website shows it as a page, and App Builder shows the same steps beside the
// editor when a link opens it with ?lesson=<course>/<lesson> (or ?tutorial=<url>). Off otherwise.
//
// What App Builder takes from the lesson (the tutorials' own format, tools/lesson-core.mjs there):
//   ## Step title              one tutorial step per section whose ```step block has try: { playground: appbuilder, keep }
//   ### Task title             a step with two or more tasks becomes one tutorial step per task
//   the section's text         shown in the step card (simple Markdown: lists, bold, italic, code, links)
//   check: { type: code, rules }   the step ticks itself when the rules pass on the sheet text (same rules as the page:
//                                  contains, event, lacks). No code check: the student just moves on with Next.
//   clip:                       the lesson clip's click and type selectors (data-ab labels) are what the tutorial
//                               points at, in order; its captions say what that pointer is for
//   clip expect: on the app      a "Try it" tick: the running app (preview or Run tab) shows that, or the object changed
//                               from how it was designed (students type their own numbers, not the clip's)
//   try: { starter, level }     the first such step's starter is the project the tutorial starts from (one project
//                               all the way through, like the lesson's `keep:`), and its level is the level
// An App Builder step before the first build step with its own starter (Try the finished app) becomes step 1: its
// text and a button that opens that app in a player over the editor, so the student's own work is never swapped.
// Steps with no App Builder (a quiz) stay on the website.
// No DOM here, so tests run it in Node. Imports nothing from core/ or the editor.
import yaml from 'js-yaml';
import { COMPONENTS } from '../core/components.js';
import { lessonTests, runTests, allPass, explain } from './behaviour-tests.js';

const STEP_RE = /```step[ \t]*\n([\s\S]*?)\n```[ \t]*\n?/;

// A ```code file#region block inside the lesson is that file's region (the tutorials' inline code).
export function inlineFiles(text) {
  const files = {};
  const rest = text.replace(/^```code[ \t]+([\w.\-/]+)#([\w-]+)[ \t]*\n([\s\S]*?)\n```[ \t]*$\n?/gm, (_, file, name, body) => {
    files[file] = (files[file] || '') + `// region: ${name}\n${body}\n// endregion\n`;
    return '';
  });
  return { files, rest };
}

// file#region: the lines between `// region: name` and `// endregion` (any comment style the tutorials use)
export function region(text, name) {
  const marker = /^\s*(?:#|\/\/|<!--|\/\*|%%)\s*(end)?region\b\s*:?\s*([\w-]*)/;
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  if (!name) return lines.filter((l) => !marker.test(l)).join('\n').trim();
  const out = [];
  let on = false;
  for (const line of lines) {
    const m = line.match(marker);
    if (m && !m[1] && m[2] === name) { on = true; continue; }
    if (m && m[1] && on) break;
    if (on) out.push(line);
  }
  if (!out.length) throw new Error(`region "${name}" not found`);
  return out.join('\n').trim();
}

// What the student is pointed at, from a lesson clip: click and type actions, each with the caption before it.
export function targetsOf(clip) {
  const out = [];
  let caption = '';
  for (const a of Array.isArray(clip) ? clip : []) {
    if (!a || typeof a !== 'object') continue;
    if (a.caption) caption = typeof a.caption === 'string' ? a.caption : a.caption.text || '';
    // a single letter pressed straight after a click picks a dropdown's option by its first letter
    if (typeof a.press === 'string' && a.press.length === 1 && out.length && out[out.length - 1].action === 'click' && !out[out.length - 1].key) { out[out.length - 1].key = a.press; continue; }
    // arrow keys straight after a click move a dropdown's choice up or down from where it was
    const last = out[out.length - 1];
    if ((a.press === 'ArrowUp' || a.press === 'ArrowDown') && last?.action === 'click' && !last.key) { last.arrows = (last.arrows || 0) + (a.press === 'ArrowDown' ? 1 : -1); continue; }
    // Escape in a clip closes a dialog without choosing (e.g. clicking a condition to select its event): Cancel
    if (a.press === 'Escape') { out.push({ selector: "dialog[open] [data-ab='cancel']", action: 'click', caption: 'Close this (Cancel): the event stays selected.', closes: true }); continue; }
    const sel = a.click?.selector || a.type?.selector;
    if (sel) out.push({ selector: sel, action: a.click ? 'click' : 'type', caption, ...(a.type ? { text: String(a.type.text ?? '') } : {}) });
  }
  return out;
}

// What the running app should show, from a clip's expect: lines on the app (not on the editor). `after` is the last
// object the clip clicked in the app before it, so the step can say "click SaveButton, then …".
export function triesOf(clip) {
  const out = [];
  let after = '';
  for (const a of Array.isArray(clip) ? clip : []) {
    const sel = a?.click?.selector || a?.expect?.selector || '';
    const inApp = /\.preview-col|\.view-run/.test(sel);
    const widget = sel.match(/widget:(\w+)/)?.[1] || '';
    if (a?.click && inApp && widget) after = widget;
    if (a?.expect && inApp && (widget || /\.stage\b/.test(sel))) out.push({ widget, contains: String(a.expect.contains ?? ''), after });
  }
  return out;
}

// Variables a step names in bold or italics (*Minutes*), so the tutorial can point at their live values.
export function mentionedVariables(body, names) {
  return names.filter((n) => new RegExp(`\\*{1,2}${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*{1,2}`).test(body));
}

// The same rules as the lesson page (waypoints-tutorials tools/lesson-core.mjs, kind 'appbuilder'): spaces ignored;
// contains anywhere; each event list all on one event line; lacks nowhere.
export function evalRules(rules, text) {
  const flat = (s) => String(s).replace(/\s+/g, '');
  const lines = String(text).split('\n').filter((l) => l.startsWith('event:')).map(flat);
  const all = flat(text);
  const out = [];
  for (const f of rules?.contains || []) out.push({ label: `Has ${f}`, ok: all.includes(flat(f)) });
  for (const fs of rules?.event || []) { const list = [].concat(fs); out.push({ label: `One event with ${list.join(' + ')}`, ok: lines.some((l) => list.every((f) => l.includes(flat(f)))) }); }
  for (const f of rules?.lacks || []) out.push({ label: `No ${f}`, ok: !all.includes(flat(f)) });
  return out;
}
export const passes = (rules, text) => evalRules(rules, text).every((r) => r.ok);

// A rule about the student's own tests (the `test: <name> (passes|fails|planned)` lines checkText adds) in words a student
// can use: { label, fix }, what the check asks and what to do about it; null for any other rule. The same function, with
// the same words, as the lesson page (waypoints-tutorials tools/lesson-core.mjs): change both together.
export function ownTestWords(frag, lacks, text) {
  var m = /^(?:test:\s*(.*?))?\s*(?:\((passes|fails|planned)\))?$/.exec(String(frag).trim());
  if (!m || (m[1] === undefined && !m[2])) return null;
  var name = m[1] || '', state = m[2] || '', q = function (n) { return '\u201C' + n + '\u201D'; };
  var own = String(text || '').split('\n').map(function (l) { return /^test: (.*) \((passes|fails|planned)\)$/.exec(l); }).filter(Boolean);
  var named = function (st) { return own.filter(function (t) { return t[2] === st; }).map(function (t) { return t[1]; }); };
  var fails = named('fails'), planned = named('planned');
  var check = ' Check your app first, then your test.', run = ' Record it, or type its steps and what should happen.';
  if (lacks) {
    if (name) return state === 'planned' ? { label: 'Your sketch has its own name', fix: 'Give your sketch a name of its own, in place of ' + q(name) + '.' } : null;
    if (state === 'fails') return { label: 'None of your tests fail', fix: (fails.length > 1 ? fails.length + ' of your tests fail.' : 'Your test ' + (fails.length ? q(fails[0]) + ' ' : '') + 'fails.') + check };
    if (state === 'planned') return { label: 'No tests are still sketches', fix: (planned.length > 1 ? planned.length + ' of your tests are still sketches. Record them, or type their steps and what should happen.' : (planned.length ? q(planned[0]) : 'Your test') + ' is still a sketch.' + run) };
    return null;
  }
  if (!name) {
    if (state === 'passes') return { label: 'At least one of your tests passes', fix: fails.length ? 'None of your tests pass yet.' + check : planned.length ? 'Your test is still a sketch.' + run : 'Add a test on the Tests tab: record it, or type its steps and what should happen.' };
    if (state) return null;
    return { label: 'A test on the Tests tab', fix: 'Add a test: press + Sketch on the Tests tab.' };
  }
  if (state === 'planned') return { label: 'A sketch called ' + q(name), fix: 'Add a sketch called ' + q(name) + ' on the Tests tab.' };
  if (state === 'passes') return { label: q(name) + ' runs and passes', fix: fails.indexOf(name) >= 0 ? q(name) + ' fails.' + check : planned.indexOf(name) >= 0 ? q(name) + ' is still a sketch.' + run : 'Add a test called ' + q(name) + ' on the Tests tab.' };
  return null;
}

// A step's check as a "still to do" list in plain words, each with what kind of thing it asks for, so the tutorial can
// show progress inside a step and point at the right control when the clip doesn't match what the student is doing:
//   object SaveButton (button) -> { type: 'object', name: 'SaveButton', kind: 'button', label: 'a Button called SaveButton' }
//   (text input)               -> { type: 'object', name: '', kind: 'input', label: 'a Text input' }
//   variable Minutes =         -> { type: 'variable', name: 'Minutes', label: 'a variable called Minutes' }
//   event: [a, b]              -> { type: 'event', frags: [a, b], label: 'an event: a → b' }
const KIND_BY_LABEL = Object.fromEntries(Object.values(COMPONENTS).map((c) => [c.label.toLowerCase(), c]));
export function todo(rules, text) {
  if (!rules) return [];
  const results = evalRules(rules, text);
  const items = [
    ...(rules.contains || []).map((f) => {
      const own = ownTestWords(f, false, text);
      if (own) return { type: 'other', rule: String(f), ...own };
      // the object's kind in brackets, perhaps with its settings after: object EntriesTable (table) text "" shows Entries
      const m = String(f).trim().match(/^(?:object (\w+) )?\(([^)]+)\)(?:\s+(.*))?$/);
      const c = m && KIND_BY_LABEL[m[2].toLowerCase()];
      const more = m?.[3] ? m[3].replace(/^text ""\s*/, '').trim() : '';
      // present: an object of that name and kind is there already (only its settings, `more`, are still to do)
      // text "Save" in a rule: the object's text, which the tutorial can guide (select it, then its Text box)
      const wantText = m?.[3]?.match(/^text "((?:[^"\\]|\\.)*)"/)?.[1];
      if (c) return { type: 'object', name: m[1] || '', kind: c.id, label: `a ${c.label}${m[1] ? ` called ${m[1]}` : ''}${more ? ` (${more})` : ''}`,
        more, ...(wantText ? { text: wantText.replace(/\\(.)/g, '$1') } : {}),
        // present: one of that name (or, unnamed, that kind) is there already; only its settings are left to do
        present: String(text).replace(/\s+/g, '').includes((m[1] ? `object${m[1]}(${m[2]})` : `(${m[2]})`).replace(/\s+/g, '')) };
      const v = String(f).trim().match(/^(variable|list|table) (\w+)(?: =\s*(.*))?$/);
      if (v) {
        let value = v[3] ?? ''; try { if (value) value = String(JSON.parse(value)); } catch { /* as written */ }
        return { type: v[1] === 'variable' ? 'variable' : 'other', name: v[2], value, label: `a ${v[1]} called ${v[2]}${value !== '' ? `, starting at ${value}` : ''}` };
      }
      return { type: 'other', label: String(f) };
    }),
    ...(rules.event || []).map((fs) => ({ type: 'event', frags: [].concat(fs).map(String), label: 'an event: ' + [].concat(fs).join(' \u2026 ') })),
    ...(rules.lacks || []).map((f) => { const own = ownTestWords(f, true, text); return own ? { type: 'other', rule: String(f), ...own } : { type: 'other', label: `no longer: ${f}` }; }),
  ];
  return items.map((it, i) => ({ ...it, ok: results[i].ok }));
}

// lesson.md text -> { title, starter: 'app.json#start', level, steps: [{ title, body, check, targets }], files }
export function parseLesson(raw) {
  raw = String(raw).replace(/\r\n/g, '\n');
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!fm) throw new Error('This isn’t a lesson: it should start with --- frontmatter ---.');
  const meta = yaml.load(fm[1]) || {};
  let { files, rest } = inlineFiles(raw.slice(fm[0].length));
  // the lesson's goals (the "Now you can" a student sees on the lesson page) come from the teacher block; nothing
  // else of it reaches students
  let goals = [];
  for (const tb of rest.matchAll(/^```teacher[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm)) goals = goalsOf(tb[1]) || goals;
  // and its solutions (step id -> file#region): the apps Guide me works out an open step's clicks from
  let solutions = {};
  for (const tb of rest.matchAll(/^```teacher[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm)) solutions = solutionsOf(tb[1]) || solutions;
  rest = rest.replace(/^```teacher[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, ''); // teacher notes never reach students
  rest = rest.replace(/^```test[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, ''); // behaviour tests (edu/behaviour-tests.js) aren't shown either
  const sections = rest.split(/^## /m).slice(1);
  let keep, starter, level;
  const steps = [];
  const quiz = []; // the lesson's own multiple-choice questions, for the end card's quick check
  let sec = 0; // the website numbers every section: its clip video is clips/step-<sec>.mp4
  for (const chunk of sections) {
    sec++;
    const nl = chunk.indexOf('\n');
    const title = (nl === -1 ? chunk : chunk.slice(0, nl)).trim();
    let body = nl === -1 ? '' : chunk.slice(nl + 1);
    const m = body.match(STEP_RE);
    if (!m) continue;
    let config;
    try { config = yaml.load(m[1]) || {}; } catch { continue; }
    body = body.replace(m[0], '');
    for (const c of [config.check, ...(Array.isArray(config.tasks) ? config.tasks.map((k) => k?.check) : [])]) {
      if (c?.type === 'question' && c.q && Array.isArray(c.options) && Number.isInteger(c.answer)) {
        quiz.push({ q: String(c.q), options: c.options.map(String), answer: c.answer, feedback: Array.isArray(c.feedback) ? c.feedback.map((f) => (f == null ? '' : String(f))) : [], explain: String(c.explain || '') });
      }
    }
    const t = config.try;
    if (t?.playground !== 'appbuilder') continue;
    if (!t.keep) {
      // Try the finished app: only before the build starts, and only one
      if (keep === undefined && t.starter && !steps.length) steps.push({ title, body: body.trim(), check: null, targets: [], tries: [], clip: '', play: String(t.starter) });
      continue;
    }
    if (keep === undefined) { keep = t.keep; starter = t.starter; level = t.level; }
    else if (t.keep !== keep) continue;
    const targets = targetsOf(config.clip);
    const clip = Array.isArray(config.clip) && config.clip.length ? `step-${sec}` : '';
    const secs = body.split(/^### /m);
    const lead = secs.shift().trim();
    if (secs.length >= 2) {
      secs.forEach((s, n) => {
        const nl2 = s.indexOf('\n');
        const task = Array.isArray(config.tasks) ? config.tasks[n] || {} : {};
        steps.push({ title: (nl2 === -1 ? s : s.slice(0, nl2)).trim(), part: title, body: [n === 0 ? lead : '', nl2 === -1 ? '' : s.slice(nl2 + 1).trim()].filter(Boolean).join('\n\n'),
          check: codeCheck(task.check), targets: n === 0 ? targets : targetsOf(task.clip), tries: n === 0 ? triesOf(config.clip) : triesOf(task.clip), clip: n === 0 ? clip : '', start: String(t.starter || ''), guide: guideOf(task.guide ?? config.guide), hints: hintList(task.hint ?? task.hints), key: `step-${sec}#t${n + 1}` });
      });
    } else steps.push({ title, body: body.trim(), check: codeCheck(config.check), targets, tries: triesOf(config.clip), clip, start: String(t.starter || ''), guide: guideOf(config.guide), hints: hintList(config.hint ?? config.hints), key: `step-${sec}` }); // start: the lesson's starter for this step
  }
  if (keep === undefined) throw new Error('This lesson has no App Builder build steps to guide.');
  // Every object a lesson names in its checks, with its kind ({ MinutesInput: 'input', ... }): a later step's events
  // may use one the student's app doesn't have (skipped the rename, or work saved before a lesson renamed it).
  const names = {};
  for (const st of steps) for (const it of todo(st.check?.rules, '')) if (it.type === 'object' && it.name) names[it.name] = it.kind;
  // behaviour tests (issue log 26): a step or task's ```test blocks decide its tick in place of its text rules
  for (const b of lessonTests(raw)) { const st = steps.find((x) => x.key === b.key); if (st?.check && b.tests.length) st.tests = b.tests; }
  return { title: meta.title ? String(meta.title) : 'Tutorial', starter: starter || '', level: Number(level) || null, steps, files, names, goals, quiz, solutions };
}
// A step's solution app (the teacher notes' solutions:, else app.json#sol-<step>, as the tutorials site finds them)
export const solutionRef = (tutorial, step) => tutorial.solutions?.[step.key] || 'app.json#sol-' + String(step.key).replace('#', '-');
function solutionsOf(text) {
  try { const s = yaml.load(String(text))?.solutions; return s && typeof s === 'object' ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) : null; } catch { return null; }
}
// "I can …" lines from teacher notes (YAML with goals:), or null
function goalsOf(text) {
  try { const g = yaml.load(String(text))?.goals; return Array.isArray(g) && g.length ? g.map(String) : null; } catch { return null; }
}
// A step's or task's hint: (one, or a list from a nudge to the answer), as on the lesson page
const hintList = (x) => (x == null ? [] : [].concat(x).map((v) => String(typeof v === 'object' && v ? v.text ?? '' : v)).filter(Boolean));
const codeCheck = (c) => (c && c.type === 'code' && c.rules ? { text: String(c.text || ''), rules: c.rules, ...(c.how ? { how: c.how } : {}) } : null); // how: text rules kept beside behaviour tests

// What a tutorial link fetches: a lesson.md, or the lesson's source.json from the tutorials site ({ title, files },
// written beside each lesson page for Create's "Make your own version"), whose files hold lesson.md and app.json.
export function parseSource(text) {
  const t = String(text);
  if (!t.trimStart().startsWith('{')) return parseLesson(t);
  let src;
  try { src = JSON.parse(t); } catch { throw new Error('The lesson file couldn\u2019t be read.'); }
  const md = src?.files?.['lesson.md'];
  if (typeof md !== 'string') throw new Error('That isn\u2019t a lesson.');
  const tut = parseLesson(md);
  for (const [name, body] of Object.entries(src.files)) if (name !== 'lesson.md' && typeof body === 'string' && !(name in tut.files)) tut.files[name] = body;
  if (!tut.goals.length && typeof src.files['teacher.yml'] === 'string') tut.goals = goalsOf(src.files['teacher.yml']) || [];
  return tut;
}

// The step's video on the tutorials site (beside the lesson page: clips/step-N.mp4, with a transcript .vtt), or '' when
// the lesson didn't come from there (a lesson.md on GitHub or localhost has no recorded clips beside it).
export function clipUrls(step, lessonUrl) {
  if (!step.clip || !/^https:\/\/([a-z0-9-]+\.)*learningwaypoints\.com\//.test(lessonUrl || '')) return null;
  const at = (ext) => new URL(`clips/${step.clip}.${ext}`, lessonUrl).href;
  return { video: at('mp4'), poster: at('jpg'), captions: at('vtt') };
}

// What a step looks like when it's done, for a step with no video (9 Dec 2026): the tutorials site draws it at build
// time from the step's solution app (render-pictures, section appbuilder): _pictures/appbuilder/<lesson>/<step-N[-tK]>.png
export function pictureUrl(step, lessonUrl) {
  if (!step.key || !/^https:\/\/([a-z0-9-]+\.)*learningwaypoints\.com\//.test(lessonUrl || '')) return null;
  const u = new URL(lessonUrl), slug = u.pathname.replace(/^\/|\/$/g, '').replace(/\/(source\.json|lesson\.md)$/, '');
  return new URL(`/_pictures/appbuilder/${slug}/${step.key.replace('#', '-')}.png`, u).href;
}

// "Stuck?" hints: the clip's captions, in order, without repeats.
export const hintsOf = (step) => [...new Set(step.targets.map((t) => t.caption).filter(Boolean))];

// Objects this step's unmet events use by name that the app doesn't have, when the lesson says what kind they are:
// [{ type: 'object', name, kind, label, used: true }]. projectNames: the names the app has.
export function missingUsed(tutorial, step, text, projectNames) {
  const out = [];
  for (const it of todo(step.check?.rules, text)) {
    if (it.ok || it.type !== 'event') continue;
    for (const f of it.frags) for (const w of f.match(/[A-Za-z_]\w*/g) || []) {
      const kind = tutorial.names?.[w];
      if (kind && !projectNames.has(w) && !out.some((o) => o.name === w)) out.push({ type: 'object', name: w, kind, label: `a ${COMPONENTS[kind]?.label || kind} called ${w} (this step's events use it)`, used: true });
    }
  }
  return out;
}

// Behaviour tests (issue log 26, 21 Dec 2026): on a step with tests, the tests decide the tick, so any route that works
// passes, plus the check's how: rules where the lesson's point is how (water sound's Once while true). Its text rules
// are then not used here (the lesson page still reads them until it runs the tests). Results are kept per step for the
// project as it is (JSON), so asking again costs nothing.
const runs = new WeakMap(); // step -> { json, results }
export function testResults(step, project, json) {
  if (!step?.tests?.length || !project) return null;
  json ??= JSON.stringify(project);
  const was = runs.get(step);
  if (was && was.json === json) return was.results;
  let results;
  try { results = runTests(project, step.tests); } catch (e) { results = step.tests.map((t) => ({ name: t.name, pass: false, steps: [], expect: [], error: e.message })); }
  runs.set(step, { json, results });
  return results;
}
export const tested = (step) => !!step?.tests?.length;
export function stepPasses(step, text, project, json) {
  if (!step.check) return null;
  const res = testResults(step, project, json);
  if (!res) return passes(step.check.rules, text);
  return allPass(res) && (!step.check.how || passes(step.check.how, text));
}
// A tested step's checklist (test names, then any how: items) and what Check my work says for it
export function testItems(step, text, project) {
  const res = testResults(step, project) || [];
  return [...res.map((r) => ({ type: 'test', label: r.name, ok: r.pass })), ...(step.check.how ? todo(step.check.how, text) : [])];
}
export function testGaps(step, text, project) {
  const res = testResults(step, project) || [];
  const out = res.filter((r) => !r.pass).map((r) => ({ name: r.name, lines: explain(r) }));
  if (step.check.how) for (const g of whatsMissing(step.check.how, text)) out.push({ name: '', lines: [g] });
  return out;
}

// Which steps are done: a step with a check is done while its rules (or its tests) pass, so undoing un-ticks it.
export const ticks = (tutorial, text, project) => { const json = project ? JSON.stringify(project) : undefined; return tutorial.steps.map((s) => stepPasses(s, text, project, json)); };

// Where a tutorial comes from. ?lesson=code/apps/practice-tracker reads that lesson as published on the tutorials site
// (its source.json), so the tutorial matches the page students see. ?tutorial=<url>: a lesson.md or source.json on an
// allowed site (Waypoints, the tutorials repo on GitHub, or a local copy while writing one); a lesson page's own
// address (ending in /) means its source.json.
export const LESSON_BASE = 'https://tutorials.learningwaypoints.com/';
const ALLOWED = [/^https:\/\/([a-z0-9-]+\.)*learningwaypoints\.com\//, /^https:\/\/raw\.githubusercontent\.com\/edu-matthew-pham\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//];
export function tutorialUrl(params, here) {
  const lesson = params.get('lesson');
  if (lesson) {
    if (!/^[\w-]+(\/[\w-]+)+$/.test(lesson)) return { error: `"${lesson}" isn’t a lesson name like code/apps/practice-tracker.` };
    return { url: LESSON_BASE + lesson + '/source.json', id: lesson };
  }
  const t = params.get('tutorial');
  if (!t) return null;
  let url;
  try { url = new URL(t, here).href; if (url.endsWith('/')) url += 'source.json'; } catch { return { error: 'That tutorial link couldn’t be read.' }; }
  if (!ALLOWED.some((re) => re.test(url))) return { error: 'Tutorials open only from Learning Waypoints or its tutorials repo.' };
  return { url, id: url.replace(/^https?:\/\//, '').replace(/\/(lesson\.md|source\.json)$/, '') };
}

// A project from beside the lesson (or inside it): `file#region`. loadStarter: the one the tutorial starts from.
export const loadStarter = (tutorial, lessonUrl, fetchText) => loadRef(tutorial, tutorial.starter, lessonUrl, fetchText);
export async function loadRef(tutorial, ref, lessonUrl, fetchText) {
  if (!ref) return null;
  const [file, name] = ref.split('#');
  const text = tutorial.files[file] ?? await fetchText(new URL(file, lessonUrl).href);
  return JSON.parse(region(text, name));
}

// The list of guided tutorials: published by the tutorials site with each full publish (appbuilder-tutorials.json,
// generated from every lesson with an App Builder try box; courses in pathway order, lessons in course order), so a
// new lesson joins by itself and App Builder keeps no copy. Shape v1:
//   { v: 1, site, courses: [{ path, title, units: [{ id, title }], lessons: [{ slug, title, summary, unit, optional }] }] }
// Read leniently: anything unexpected in one lesson drops that lesson, not the list.
export const TUTORIAL_LIST = LESSON_BASE + 'appbuilder-tutorials.json';
export function parseTutorialList(json) {
  const d = typeof json === 'string' ? JSON.parse(json) : json;
  if (!d || d.v !== 1 || !Array.isArray(d.courses)) throw new Error('The list of tutorials is in a newer form than this App Builder reads.');
  const slug = /^[\w-]+(\/[\w-]+)+$/;
  return d.courses.filter((c) => c && Array.isArray(c.lessons)).map((c) => {
    const units = new Map((Array.isArray(c.units) ? c.units : []).filter((u) => u?.id).map((u) => [String(u.id), String(u.title || '')]));
    const lessons = c.lessons.filter((l) => l && slug.test(String(l.slug || '')) && l.title).map((l) => ({
      slug: String(l.slug), title: String(l.title), summary: String(l.summary || ''), unit: String(l.unit || ''), optional: !!l.optional }));
    // lessons grouped by unit, in the order the units first appear
    const groups = [];
    for (const l of lessons) {
      let g = groups.find((x) => x.unit === l.unit);
      if (!g) groups.push(g = { unit: l.unit, title: units.get(l.unit) || '', lessons: [] });
      g.lessons.push(l);
    }
    return { path: String(c.path || ''), title: String(c.title || c.path || 'Tutorials'), groups };
  }).filter((c) => c.groups.length);
}

// The list in sections, shown one at a time so a long pathway isn't daunting. A unit may name its section
// ("section": "First apps"); units without one fall in their course's own section (the course's title). Sections keep
// the list's order: [{ title, groups: [{ unit, title, lessons }] }].
export function tutorialSections(json) {
  const d = typeof json === 'string' ? JSON.parse(json) : json;
  const courses = parseTutorialList(d);
  const named = new Map();
  for (const c of d.courses || []) for (const u of (Array.isArray(c?.units) ? c.units : [])) if (u?.id && typeof u.section === 'string' && u.section.trim()) named.set(`${c.path}|${u.id}`, u.section.trim());
  const sections = [];
  for (const c of courses) for (const g of c.groups) {
    const title = named.get(`${c.path}|${g.unit}`) || c.title;
    let sec = sections[sections.length - 1];
    if (!sec || sec.title !== title) sections.push(sec = { title, groups: [] });
    sec.groups.push(g);
  }
  return sections;
}

// ---------------- breaking a step down (2 Dec 2026) ----------------
// Matthew, 2 Dec 2026: a long step read as one big list. A step's clip is already split by its captions ("When
// ModeButton is clicked: Dark is true, and dark colours.", then "Then the title's colour…"), so each caption is a part
// of the step, shown one at a time. Nothing new in the lesson format: the lesson stays the one source.

// The clip's parts: runs of targets that share a caption -> [{ caption, from, to }] (to is one past the last target)
export function partsOf(targets) {
  const out = [];
  (targets || []).forEach((t, i) => {
    const last = out[out.length - 1];
    if (last && last.caption === (t.caption || '')) last.to = i + 1;
    else out.push({ caption: t.caption || '', from: i, to: i + 1 });
  });
  // moves before the clip's first caption (opening the Events tab) belong to the first captioned part, not a part of
  // their own with no words (3 Dec 2026, Matthew: "Part 1 of 2 — Follow the highlight" was just that tab)
  if (out.length > 1 && !out[0].caption) { out[1].from = 0; out.shift(); }
  return out;
}
// Which part target pointer `ptr` is in (past the end: the last part)
export const partAt = (parts, ptr) => Math.max(0, parts.findIndex((p) => ptr < p.to) === -1 ? parts.length - 1 : parts.findIndex((p) => ptr < p.to));

// A step's text up to its first list: the "what this is and why", kept on the card while the list itself is shown a
// part at a time.
export function introOf(body) {
  const out = [];
  for (const b of String(body || '').split(/\n\s*\n/)) { if (/^\s*(\d+\.|[-*])\s/.test(b)) break; out.push(b); }
  return out.join('\n\n');
}

// When the clip has shown its part and the step's text asks for more, the student works from the words: one thing at
// a time, in the check's order, rather than the whole checklist at once. An event is broken down further, one action
// at a time: the first of its parts not yet on the event line that has the most of them.
//   -> { label, left } (left: how many more after this one), or null when everything is there
// Check my work (8 Dec 2026, Matthew: outside guided mode, a check that doesn't tick says nothing): every part the
// step's check still needs, in plain words, with what's there already where an event is half done.
export function whatsMissing(rules, text) {
  const flat = (x) => String(x).replace(/\s+/g, '');
  const lines = String(text).split('\n').filter((l) => l.startsWith('event:')).map(flat);
  const out = [];
  const lacks = (rules?.lacks || []).map(flat);
  for (const it of todo(rules, text).filter((i) => !i.ok)) {
    if (it.fix) { // about the student's own tests
      // said once: a test that fails (or is still a sketch) is named by its own lacks: rule
      const why = /Check your app first/.test(it.fix) ? '(fails)' : /still a sketch/.test(it.fix) ? '(planned)' : '';
      if (!why || flat(it.rule) === why || !lacks.includes(why)) out.push(it.fix);
      continue;
    }
    if (it.type === 'event') {
      let best = null, bestN = 0;
      for (const l of lines) { const n = it.frags.filter((f) => l.includes(flat(f))).length; if (n > bestN) { best = l; bestN = n; } }
      if (!best) { out.push(`There\u2019s no event yet for \u201C${it.frags[0]}\u201D.`); continue; }
      const has = it.frags.find((f) => best.includes(flat(f)));
      const missing = it.frags.filter((f) => !best.includes(flat(f)));
      out.push(`Your event with \u201C${has}\u201D still needs: ${missing.map((m) => `\u201C${m}\u201D`).join(', then ')}. Check the spelling and the order.`);
    } else if (it.type === 'object') {
      out.push(it.present ? `${it.name || `Your ${it.label.replace(/^a /, '').replace(/ \(.*$/, '')}`} is there, but check it has ${it.more}.` : `Add ${it.label}.`);
    } else if (it.type === 'variable') out.push(`Make ${it.label}.`);
    else out.push(/^no longer: /.test(it.label) ? `Take out: ${it.label.replace(/^no longer: /, '')}.` : `Your app needs: ${it.label}.`);
  }
  return out;
}

export function nextInstruction(rules, text) {
  const items = todo(rules, text).filter((i) => !i.ok);
  if (!items.length) return null;
  const first = items[0], left = items.length - 1;
  if (first.type !== 'event') {
    const label = first.fix ? first.fix : /^no longer: /.test(first.label) ? first.label.replace(/^no longer: /, 'Take out: ')
      : first.type === 'other' && !/^a (list|table) /.test(first.label) ? `Your app needs: ${first.label}` : `Add ${first.label}`;
    return { label, left, item: first };
  }
  const flat = (s) => String(s).replace(/\s+/g, '');
  const lines = String(text).split('\n').filter((l) => l.startsWith('event:')).map(flat);
  let best = null, bestN = 0;
  for (const l of lines) { const n = first.frags.filter((f) => l.includes(flat(f))).length; if (n > bestN) { best = l; bestN = n; } }
  const missing = first.frags.filter((f) => !best || !best.includes(flat(f)));
  const head = first.frags[0];
  if (!best) return { label: `Add an event: ${head}`, left: left + first.frags.length - 1, item: first, frag: head };
  return { label: `The event “${first.frags.find((f) => best.includes(flat(f)))}” still needs: ${missing[0]}`, left: left + missing.length - 1, item: first, frag: missing[0] };
}

// A step's `guide:` (2 Dec 2026, Matthew: say it in the lesson rather than work it out from the clip):
//   locked: the ring leads the whole step and only what it points at works (the lesson audit checks the clip finishes
//           the step's check);
//   open:   no ring and no lock: one instruction at a time, with Show me to see the highlight when wanted;
//   guided: locked while the clip leads (the part it shows), then the student's turn for what the step's text asks
//           beyond it (the audit notes a guided step whose clip finishes it all: that one could be locked);
//   '' (not set): a fallback only (Matthew, 3 Dec 2026: every step should say), treated as guided.
export const GUIDES = ['locked', 'guided', 'open'];
export const guideOf = (g) => (GUIDES.includes(String(g ?? '').trim()) ? String(g).trim() : '');
