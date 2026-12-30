// How people use an app, from its plan (core/app-plan.js: `## How people use it`), as a how-to that plays in it (edu/howto.js).
// The plan says "Press Save song" or "Type River Road in Song", so each step is looked for on the screen the app is really on by then,
// by the words people see. The same steps play on the starter screens and in the finished app, whatever its objects are called.
import { runTest, readStep } from './behaviour-tests.js';
import { checkPlan, walkPlan, rowFit, samePlanName as same, planKey as key } from '../core/app-plan.js';
import { menuScreens } from '../core/every-screen.js';

const ROWS = new Set(['repeater', 'table', 'list', 'gallery', 'calendar', 'map']);
const plain = (s) => String(s).replace(/[\n"]/g, ' ').trim();
const cells = (row) => (row && typeof row === 'object' ? Object.values(row) : [row]).filter((v) => ['string', 'number'].includes(typeof v));
const near = (a, b) => { const x = key(a), y = key(b); return x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x)); };
// "Tue 23 Feb" as a date box keeps it, 2027-02-23, or ''. A plan leaves the year out
function isoDate(words) {
  if (/^\d{4}-\d\d-\d\d$/.test(words)) return words;
  const near = { yesterday: -1, today: 0, tomorrow: 1 }[words.trim().toLowerCase()], now = new Date();
  if (near !== undefined) { now.setDate(now.getDate() + near); return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); }
  const said = words.replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/i, ''), d = new Date(/\d{4}/.test(said) ? said : `${said} 2027`);
  return /[a-z]{3}/i.test(said) && /\d/.test(said) && !isNaN(d) ? [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-') : '';
}
const rowOf = (rows, words) => { const day = isoDate(words), i = rows.findIndex((r) => cells(r).some((v) => same(v, words) || (day && v === day))); return i >= 0 ? i : rows.findIndex((r) => cells(r).some((v) => near(v, words))); };
const called = (inst, words, kind) => [inst.props.label, inst.props.placeholder, inst.object.replace(new RegExp(`(${kind})\\d*$`, 'i'), '')].filter(Boolean);
const best = (list, words, kind) => list.find((i) => called(i, words, kind).some((n) => same(n, words))) || list.find((i) => called(i, words, kind).some((n) => near(n, words)));

// Is this answer in these words? $60 is in "$60.00 to collect" and 1200 is "1,200", but 6 isn't in 60
const tidy = (t) => String(t ?? '').toLowerCase().replace(/[$£€](?=\d)|(?<=\d)\s?%/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d)\.0+(?!\d)/g, '$1').replace(/\s+/g, ' ').trim();
function has(text, answer) {
  const t = tidy(text), a = tidy(answer), part = (c) => !!c && /[\p{L}\p{N}]/u.test(c);
  for (let i = a ? t.indexOf(a) : -1; i >= 0; i = t.indexOf(a, i + 1)) {
    const next = t.slice(i + a.length);
    if (!(part(t[i - 1]) && part(a[0])) && !(part(next[0]) && part(a.at(-1))) && !(/\d$/.test(a) && /^\.\d/.test(next)) && !(/^\d/.test(a) && /\d\.$/.test(t.slice(0, i)))) return true;
  }
  return false;
}
// Numbers as a table keeps them, 0.7200000001, are also what people see: 0.72. A sign for money or a percentage may only be in the words round it
const seenAs = (v) => (typeof v === 'number' && !Number.isInteger(v) ? [v, v.toFixed(2), v.toFixed(1)] : [v]);
// "Espresso change from $0.54 to $0.72" is three answers, and "40% and a warning" is one that can be looked for
const answersIn = (value) => value.split(/,\s+|\s+(?:and|then)\s+|\s+(?:chang|go|ris|fall|drop|mov|increas)\w*\s+from\s+|\s+to\s+(?=\D?\d)|\s*→\s*/i).map((x) => x.trim()).filter((x) => /[\d\p{Lu}]/u.test(x));
// The how-to line for one step of the plan, on the screen the app is on now, or why there isn't one
function lineFor(rt, project, s) {
  const seen = rt.allInstances.filter((i) => rt.isEffectivelyVisible(i)), of = (...kinds) => seen.filter((i) => kinds.includes(i.kind));
  const copy = (i) => { const n = rt.instancesOf(i.object).indexOf(i); return n > 0 ? ` copy ${n}` : ''; }, on = `on ${rt.screen?.name}`;
  if (s.op === 'press') {
    const pressed = seen.filter((i) => !['input', 'text'].includes(i.kind) && same(i.props.text, s.name) && i.props.text);
    const it = s.on ? pressed.find((i) => i.card && rowOf([i.card.row], s.on) === 0) : pressed[0];
    if (it) return { line: `Click ${it.object}${copy(it)}` };
    if (s.on && pressed.length) return { why: `there’s no ${s.on} ${on}` };
    for (const m of of('menu')) { const to = menuScreens(project, m.props).find((x) => same(x.name, s.name)); if (to) return { line: `Choose "${to.name}" in ${m.object}` }; }
    for (const t of of('tabs')) { const to = String(t.props.tabs || '').split(',').map((x) => x.trim()).find((x) => same(x, s.name)); if (to) return { line: `Choose "${to}" in ${t.object}` }; }
    // the row that fits best, in whichever list has it: "Mia 2026-12-22" is a shift, not the person
    const rows = seen.filter((l) => ROWS.has(l.kind)).flatMap((l) => { const all = rt.viewItems(l) || [], n = rowOf(all, s.name); return all.map((r, i) => ({ l, i, fit: Math.max(rowFit(cells(r), s.name), i === n ? 1 : 0) })); }).sort((a, b) => b.fit - a.fit);
    if (rows[0]?.fit) return { line: `Click ${rows[0].l.object} row ${rows[0].i}` };
    return { why: `there’s no ${s.name} ${on}` };
  }
  if (s.op === 'see') {
    const words = seen.filter((i) => i.kind !== 'input' && typeof i.props.text === 'string'), named = s.name ? best(words, s.name, 'Text|Label|Message') || words.find((i) => near(i.props.text, s.name)) : null;
    const it = [named, ...words].find((i) => i && has(i.props.text, s.value)) || seen.find((l) => ROWS.has(l.kind) && (rt.viewItems(l) || []).some((r) => cells(r).some((v) => seenAs(v).some((x) => has(x, s.value)))));
    if (it) return { line: `Point to ${it.object}${copy(it)}` };
    const parts = answersIn(s.value), all = [...words.map((i) => i.props.text), ...seen.filter((l) => ROWS.has(l.kind)).flatMap((l) => (rt.viewItems(l) || []).flatMap(cells).flatMap(seenAs))], lost = parts.filter((a) => !all.some((x) => has(x, a)));
    const place = named || seen.find((i) => ROWS.has(i.kind)) || words[0];
    if (place && parts.length && !lost.length) return { line: `Point to ${place.object}${copy(place)}` };
    if (parts.length > 1 && lost.length < parts.length) return { line: place ? `Point to ${place.object}${copy(place)}` : '', why: `${lost.join(' and ')} ${lost.length > 1 ? 'aren’t' : 'isn’t'} ${on}` };
    const says = named && !same(named.props.text, s.name) ? named.props.text.trim() : '';
    return { line: named ? `Point to ${named.object}${copy(named)}` : '', why: says ? `it says “${says}”` : `it isn’t ${on} yet` };
  }
  if (s.op === 'type') {
    const it = best(of('input'), s.name, 'Input|Box|Field|Text');
    if (!it) return { why: `there’s no Text input for ${s.name} ${on}` };
    let value = plain(s.value);
    if (it.props.takes === 'date' && !(value = isoDate(value))) return { why: `${s.name} needs a date` };
    return { line: `Type "${value}" in ${it.object}` };
  }
  const offers = of('dropdown', 'ticklist', 'tabs').map((i) => ({ i, option: (i.kind === 'tabs' ? String(i.props.tabs || '').split(',').map((x) => x.trim()) : rt.optionsOf(i).map(String)).find((o) => same(o, s.value)) })).filter((x) => x.option !== undefined);
  const it = best(offers.map((x) => x.i), s.name, 'Picker|Dropdown|Menu|Ticks|Tabs|Choice|Select') || offers[0]?.i;
  if (!it) return { why: `there’s no ${s.value} to choose ${on}` };
  const { option } = offers.find((x) => x.i === it);
  return { line: it.kind === 'ticklist' ? `Tick "${option}" in ${it.object}` : `Choose "${option}" in ${it.object}` };
}

// { script, works: ['Add a song'], stops: [{ name, step, why }] }. A walk that stops part way plays as far as it goes
export function planHowto(plan, project) {
  const { howto, tests, plan: _, ...app } = project, videos = [], works = [], stops = [];
  const follow = (use, before = []) => {
    const lines = [], steps = [], stopped = []; let end = false;
    const run = () => { let rt = null; const r = runTest(app, { name: use.name, steps: [...before, ...steps], expect: [] }, { inspect: (x) => { rt = x; } }); return { rt, error: r.steps.at(-1)?.error || r.error }; };
    let now = run();
    for (const s of use.steps) {
      if (!s.op) { lines.push(`Say: ${plain(s.text)}`); continue; }
      const found = now.rt ? lineFor(now.rt, project, s) : { why: 'it took too long' }, no = (why) => stopped.push({ name: use.name, step: s.text, why });
      if (s.op === 'see') { // an answer that isn't there is a fault, and the rest can still be tried
        if (found.why) no(found.why);
        if (found.line) lines.push(`Say: ${plain(s.text).replace(/[.;]*$/, '.')}`, `- ${found.line}`);
        continue;
      }
      if (found.line) { steps.push({ ...readStep(found.line), strict: true }); now = run(); }
      if (found.why || now.error) { no(found.why || now.error); end = true; if (found.line) steps.pop(); break; }
      lines.push(`Say: ${plain(s.text).replace(/[.;]*$/, '.')}`, `- ${found.line}`);
    }
    if (end && steps.length) lines.push('Say: That’s as far as it goes for now.');
    return { lines, steps, stopped };
  };
  const earlier = [];
  for (const use of (plan.uses || []).filter((u) => u.steps.length)) {
    let went = follow(use); const { lines, steps } = went; // a how-to always plays in a fresh copy of the app
    // a job can lean on the ones before it, such as finding the drink that was just added, so then it's tried after them
    if (went.stopped.length && earlier.length) { const after = follow(use, earlier); if (after.stopped.length < went.stopped.length) went = after; }
    if (went.stopped.length) stops.push(...went.stopped); else works.push(use.name);
    if (went.steps.length) earlier.push(...went.steps, { ...readStep('Close and reopen the app') });
    if (steps.length) videos.push([`Video: ${plain(use.name)}`, '', ...lines].join('\n'));
  }
  return { script: videos.join('\n\n'), works, stops };
}
export const stopWords = (s) => `“${s.name}” ${/^(see|check|look)\b/i.test(s.step) ? 'should show an answer it doesn’t. The plan says' : 'stops at'} “${s.step}”${/^(see|check|look)\b/i.test(s.step) ? ', but' : ':'} ${s.why}`;

// The plan a job at a time, for adding the logic in pieces the person can try: { jobs: [{ name, done, left: [...] }], next, rest: [...] }.
// A job is done when it can be followed in the app and what it saves or removes is there. rest: what's missing and in no job
export function planJobs(plan, project, { missing } = checkPlan(plan, project), { stops } = planHowto(plan, project)) {
  const asked = new Set(), jobs = (plan.uses || []).filter((u) => u.steps.length).map((u) => {
    const { needs } = walkPlan(plan, u), stopped = stops.filter((s) => s.name === u.name);
    needs.forEach((n) => asked.add(n));
    const left = [...new Set(needs)].filter((n) => missing.includes(n)).concat(stopped.map(stopWords));
    return { name: u.name, done: !left.length, left };
  });
  return { jobs, next: jobs.find((j) => !j.done)?.name || '', rest: missing.filter((m) => !asked.has(m)) };
}

// An app that came back with one job added: what's wrong with that job, or was there before and isn't now, and what's still to come
export function checkPiece(plan, project, before, piece) {
  const now = checkPlan(plan, project), was = checkPlan(plan, before), walks = planHowto(plan, project), used = planHowto(plan, before);
  const { jobs, rest } = planJobs(plan, project, now, walks), job = jobs.find((j) => j.name === piece);
  const gone = [...now.missing.filter((m) => was.found.includes(m)), ...walks.stops.filter((s) => used.works.includes(s.name) || !used.stops.some((w) => w.name === s.name && w.step === s.step)).map(stopWords)];
  const missing = [...new Set([...(job?.left || []), ...gone])];
  return { missing, later: [...jobs.filter((j) => !j.done && j.name !== piece).map((j) => j.name), ...(rest.some((r) => !missing.includes(r)) ? ['the rest of the plan'] : [])] };
}
