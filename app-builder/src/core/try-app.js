// Tries an app the way someone new to it would, before the AI window says "Ready" (site-builder/plans/site-and-app-ai-plan.md, part 1).
// Reading an app isn't enough: ChatGPT's first apps read with no mistakes and then added nothing when Add was pressed.
//
//   tryApp(project) -> { problems, buttons: { pressed, all, missed }, screens: { all, missed }, others, untried, early }
//     problems  [{ eventId, did, message }]   what broke, and what was being done. Mistakes that show without running it
//               come first (look-over.js): no did, and an objectId in place of the eventId if it's about an object
//     others    how many boxes, lists and other things were used
//     untried   what this can't stand in for: a camera, a microphone, a web page…
//     quiet     cards that do nothing when one is chosen
//     idle      functions nothing uses
//     dead      [{ objectId, object, message }] buttons that do nothing. Not a problem, as an app that's half made has some
//     early     true when it ran out of time (a very big app)
//
// It uses each screen three times, with the text boxes empty, then with 3 in them, then with Sam. It gets to a screen the way a
// person would, by pressing something that goes there, so a results screen isn't opened before there are any results.
// An app that asks User.organiser is used as an organiser as well.
// It runs a copy with nothing plugged in: no sound, downloads, links or storage. It can't tell a wrong answer from a right one.
import { Runtime } from './runtime.js';
import { asksOrganiser } from './supabase.js';
import { deadButtons, lookOver } from './look-over.js';
import { CONDITIONS } from './catalog.js';
import { dropdownOptions, tabNames } from './components.js';
import { behaviourOf } from './behaviours.js';
import { menuScreens } from './every-screen.js';
import { functionUsers } from './functions.js';
import { fmt, isRecord } from '../../../event-core/expr.js';

const TYPED = ['', '3', 'Sam'];
const LISTS = new Set(['list', 'table', 'repeater', 'gallery', 'map', 'calendar']);
const DEVICES = { embed: 'the web page', photo: 'the camera', recorder: 'the microphone', scanner: 'the camera', microbit: 'the micro:bit', phonesensors: 'the phone\u2019s sensors', video: 'the video', sound: 'the sound' };
const AFTER_CODE = new Set(['onCodeFinished', 'onCodeFailed', 'forEachResult']);
const LONGEST = 1500, MOST = 6000; // milliseconds and actions, so a big app can't hold the window up
// What the engine says when a device or page isn't there: that's this try, not the app
const NOT_THERE = /camera isn't on yet|couldn't take a photo|hasn't sent \S+ yet|nothing has been drawn or taken/;

function everyEvent(events, fn) { for (const ev of events || []) { fn(ev); everyEvent(ev.children, fn); } }

export function tryApp(project, { now = () => Date.now() } = {}) {
  const stopAt = now() + LONGEST, problems = [], told = new Set(), seen = new Set(), pressed = new Set(), used = new Set(), reached = new Set();
  let actions = 0, early = false, organiser = false;
  const nameOf = (id) => project.screens.find((s) => s.id === id)?.name;

  // what the events listen to: a Text or Image is only worth clicking if something happens
  const waits = new Set(); // events that use what a code part gave back: here that's an empty answer, so a slip in one may not be real
  const filters = new Set(), listened = new Set(), clickedBy = new Map(), keys = new Set(), groups = new Map((project.groups || []).map((g) => [g.name, g.members || []]));
  for (const sheet of [...project.screens, project.allScreens || {}, ...(project.functions || [])]) everyEvent(sheet.events, (ev) => {
    if ((ev.actions || []).some((a) => a.type === 'filterView')) filters.add(ev.id);
    for (const c of ev.conds || []) {
      if (AFTER_CODE.has(c.type)) { waits.add(ev.id); everyEvent(ev.children, (e) => waits.add(e.id)); }
      if (c.type === 'onItemClicked') { clickedBy.set(ev.id, c.target); everyEvent(ev.children, (e) => clickedBy.set(e.id, c.target)); }
      if (c.target && CONDITIONS[c.type]?.trigger) for (const name of groups.get(c.target) || [c.target]) listened.add(name);
      if (['onKey', 'onKeyUp', 'keyHeld'].includes(c.type) && c.key && c.key !== 'any') keys.add(c.key);
    }
  });

  const add = (eventId, message, did) => {
    const same = `${eventId} ${message.replace(/"[^"]*"/, '')}`; // the same slip with 3 and with Sam is one problem
    if (NOT_THERE.test(message) || waits.has(eventId) || seen.has(same) || (told.has(eventId) && /Triggers can't go in/.test(message))) return; // look-over.js has said that one
    seen.add(same);
    const list = clickedBy.get(eventId) || 'SongTable', from = project.screens.flatMap((s) => s.objects || []).find((o) => o.name === list)?.instances[0]?.source || 'songs';
    const more = /^index only works inside/.test(message) ? `. For the row that was clicked, use indexOf(${from}, ${list}.clickedItem).` : '';
    problems.push({ eventId, did, message: message + more });
  };

  for (const p of lookOver(project)) { problems.push({ ...p, did: null }); if (p.eventId) told.add(p.eventId); }

  // One run of the app from its first screen. do(action) works the same each time, so a run can be done again to get back to a screen
  function open() {
    let ran = null, filtered = null, asked = [];  const wrote = new Map(), said = new Set();
    const hooks = { onEventRan: (id) => { ran = id; if (filters.has(id)) filtered = id; }, onWrite: (name) => wrote.set(name, ran), runCode: (ask) => asked.push(ask) };
    const rt = new Runtime(structuredClone(project), { hooks, random: () => 0.5 });
    const look = (did) => {
      for (const e of rt.errors) add(e.eventId, e.message, did);
      for (const i of rt.allInstances) {
        const items = i.kind === 'list' && !rt.tables.has(i.props.source) ? rt.globals.get(i.props.source) : null, row = Array.isArray(items) && items.find(isRecord);
        if (!row || said.has(i.object)) continue;
        said.add(i.object);
        add(wrote.get(i.props.source), `${i.object} shows a whole row, "${fmt(row)}". If you want one column, add just that, such as .${Object.keys(row)[0]} on the end.`, did);
      }
    };
    const act = (a) => {
      const inst = a.object && rt.instancesOf(a.object)[a.nth];
      if (a.object && !inst) return;
      try { DO[a.op](rt, inst, a.value); rt.tick(); answer(); if (rt.pendingDialog) rt.confirmDialog(rt.pendingDialog.tag, a.typed); } catch (e) { add(null, e?.message || String(e), a.did); }
      look(a.did);
    };
    const answer = () => { for (let n = 0; asked.length && n < 20; n++) { const { box, checks, name } = asked.shift(); if (box) rt.boxDone(box, checks, { ok: true, value: checks.map(() => ({ ok: true })) }); else rt.codeDone(name, { ok: true, value: [] }); rt.tick(); } asked = []; };
    rt.user.organiser = organiser;
    try { rt.start(); rt.tick(); answer(); } catch (e) { add(null, e?.message || String(e), 'the app opened'); }
    look('the app opened');
    return { rt, act, lastFilter: () => filtered };
  }

  const ways0 = new Map(); // how each screen was first reached
  for (const [side, typed] of (asksOrganiser(project) ? [false, true] : [false]).flatMap((is) => TYPED.map((t) => [is, t]))) {
    organiser = side;
    const ways = new Map([[project.screens[0]?.id, []]]); // screen -> what to do, from the start, to get there
    for (const [screen, way] of ways) {
      let run = open(), done = [];
      const redo = (list) => { run = open(); for (const a of list) run.act(a); done = [...list]; };
      if (way.length) redo(way);
      if (run.rt.screenId !== screen) { // the app moved on as it opened: use the screen it went to
        if (!ways.has(run.rt.screenId)) ways.set(run.rt.screenId, way);
        continue;
      }
      for (let round = 0; round < 2; round++) { // twice: the second time, there's something in the lists
        const did = new Set();
        for (;;) {
          if (now() > stopAt || actions > MOST) { early = true; break; }
          const a = nextFor(run.rt, did, typed);
          if (!a) break;
          did.add(a.key); actions++;
          run.act(a); done.push(a);
          if (a.op === 'click' && a.kind === 'button') pressed.add(`${nameOf(screen)}\0${a.object}`);
          else if (a.object) used.add(`${nameOf(screen)}\0${a.object}`);
          const to = run.rt.screenId;
          if (to === screen) continue;
          if (!ways.has(to)) ways.set(to, [...done]);
          redo(done.slice(0, -1)); // back to where we were, without pressing that
          if (run.rt.screenId !== screen) break;
        }
        if (early || run.rt.screenId !== screen) break;
      }
      for (const [id, w] of ways) { reached.add(id); if (!ways0.has(id)) ways0.set(id, { way: w, side }); }
      if (early) break;
    }
    if (early) break;
  }
  for (const [screen, { way, side }] of ways0) { organiser = side; narrowing(screen, way); }
  return report();

  // Searches and filters: choosing All, or emptying the search, brings everything back; and part of a word finds something
  function narrowing(screen, way) {
    const start = () => { const run = open(); for (const a of way) run.act(a); return run.rt.screenId === screen ? run : null; };
    const first = start(); if (!first) return;
    const showing = (rt) => rt.allInstances.filter((i) => LISTS.has(i.kind)).map((i) => [i.object, rt.viewItems(i)?.length ?? 0]);
    const fewer = (rt, before) => { const now = new Map(showing(rt)); return before.find(([name, n]) => now.has(name) && now.get(name) < n); };
    for (const { object, kind } of first.rt.allInstances) {
      if (now() > stopAt) return;
      if (!listened.has(object) || (kind !== 'dropdown' && kind !== 'input')) continue;
      const run = start(), rt = run?.rt, inst = rt?.instancesOf(object)[0]; if (!inst) continue;
      const before = showing(rt);
      if (kind === 'dropdown') {
        const all = dropdownOptions(inst.props, rt.globals.get(inst.props.source)), every = all.find((o) => /^(all|any|every\w*)\b/i.test(o)); if (!every) continue;
        for (const o of all) if (o !== every) { rt.userChange(inst.id, o); rt.tick(); }
        rt.userChange(inst.id, every); rt.tick();
        const lost = fewer(rt, before), left = lost && new Map(showing(rt)).get(lost[0]);
        if (lost) problems.push({ eventId: run.lastFilter(), did: `I chose ${every} in ${object} after another choice`, message: `${lost[0]} still shows only ${left} of ${lost[1]}. Each filter stays until its own column is cleared: Filter ${lost[0]} by "column" == "".` });
        continue;
      }
      const type = (v) => { rt.typeInto(inst.id, v); rt.tick(); };
      if (inst.props.takes && inst.props.takes !== 'long') continue; // a number, date or time isn't a search
      type('zzzz'); const hid = fewer(rt, before); type('');
      if (!hid) continue; // not a search
      const lost = fewer(rt, before);
      if (lost) { problems.push({ eventId: run.lastFilter(), did: `I emptied ${object} after typing in it`, message: `${lost[0]} doesn't show everything again. An empty search needs Filter ${lost[0]} by "column" contains ${object}.text, with no condition for an empty box.` }); continue; }
      const rows = rt.viewItems(rt.instancesOf(hid[0])[0]), words = (isRecord(rows[0]) ? Object.values(rows[0]) : [rows[0]]).filter((w) => typeof w === 'string' && w.length > 4);
      const finds = (v) => { type(v); const n = rt.viewItems(rt.instancesOf(hid[0])[0]).length; type(''); return n; };
      const whole = words.find((w) => finds(w));
      if (whole && !finds(whole.slice(0, 3))) { type(whole); problems.push({ eventId: run.lastFilter(), did: `I typed part of a word in ${object}`, message: `Nothing is found until it's typed in full. For a search, use contains in place of ==.` }); }
    }
  }

  // The next thing to use on this screen: fill the boxes, then each control once, then the other tabs
  function nextFor(rt, did, typed) {
    const things = [];
    for (const inst of rt.allInstances) {
      if (!rt.isEffectivelyVisible(inst) || inst.props.disabled) continue;
      const nth = rt.instancesOf(inst.object).indexOf(inst); if (nth > 5) continue; // a few copies stand for the rest
      const put = (op, value, words, order = 1) => things.push({ op, value, object: inst.object, nth, kind: inst.kind, typed, order, did: words, key: [op, inst.object, nth, value].join('\0') });
      const { object, kind, props } = inst;
      if (kind === 'input') { const says = typed && whatFits(props, typed, object); if (says && !String(props.text ?? '')) return { ...typing(object, nth, says), key: `type\0${object}\0${nth}\0${did.size}` }; put('submit', '', `I pressed Enter in ${object}`); }
      else if (kind === 'button') put('click', '', `I pressed ${object}`);
      else if (LISTS.has(kind)) {
        if (rt.viewItems(inst)?.length) put('choose', 0, `I chose the first item in ${object}`);
        if (kind === 'table' && rt.viewItems(inst)?.length) for (const [field, { box, options }] of Object.entries(rt.editBoxesOf(inst))) put('edit', `${field}\0${box === 'pick' ? options.at(-1) ?? '' : whatFits({ takes: box }, typed || '3', field)}`, `I changed ${field} in the first row of ${object}`);
      }
      else if (kind === 'grid') put('cell', 0, `I pressed the first square in ${object}`);
      else if (kind === 'dropdown') { const all = dropdownOptions(props, rt.globals.get(props.source), rt.tables.get(props.source)?.map((f) => f.name)); for (const o of new Set([all.at(-1), all[0]])) if (o !== undefined) put('change', o, `I chose ${o} in ${object}`); }
      else if (kind === 'ticklist') { const all = rt.optionsOf(inst); for (const o of new Set([all[0], all.at(-1)])) if (o !== undefined) put('tick', o, `I ticked ${o} in ${object}`); }
      else if (kind === 'toggle') for (const on of rt.ruleOf(inst, 'mustBeFilledIn') ? [false, true] : [true, false]) put('change', on, `I switched ${object} ${on ? 'on' : 'off'}`);
      else if (kind === 'slider' || kind === 'lineargraph') for (const n of [props.max ?? 5, props.min ?? -5]) put('change', n, `I moved ${object} to ${n}`);
      else if (kind === 'codebox') { if (props.look !== 'plain') put('change', { run: true }, `I pressed Run in ${object}`); }
      else if (kind === 'drawing') put('change', 1, `I drew on ${object}`);
      else if (kind === 'piano') for (const n of [60, 67]) put('change', n, `I played note ${n} on ${object}`);
      else if (kind === 'menu') for (const s of menuScreens(rt.project, props)) { if (s.id !== rt.screen.id) put('change', s.name, `I chose ${s.name} in ${object}`, 3); }
      else if (kind === 'tabs') for (const t of tabNames(props.tabs)) put('change', t, `I opened the ${t} tab`, 3);
      else if (listened.has(object) && !DEVICES[kind] && !rt.dragMode(inst)) put('click', '', `I clicked ${object}`);
    }
    // drag each thing that can be dragged onto each place that takes it
    for (const inst of rt.allInstances) {
      if (!rt.isEffectivelyVisible(inst) || !rt.dragMode(inst)) continue;
      const nth = rt.instancesOf(inst.object).indexOf(inst); if (nth > 5) continue;
      const to = rt.dropTargets(inst.id).slice(0, 6);
      for (const t of to.length ? to : [null]) {
        const at = t && { object: t.object, nth: rt.instancesOf(t.object).indexOf(t) };
        things.push({ op: 'drag', value: at, object: inst.object, nth, kind: inst.kind, typed, order: 1, did: at ? `I dragged ${inst.object} onto ${at.object}` : `I dragged ${inst.object}`, key: ['drag', inst.object, nth, at?.object, at?.nth].join('\0') });
      }
    }
    for (const key of keys) things.push({ op: 'key', value: key, typed, order: 2, did: `I pressed the ${key} key`, key: `key\0${key}` });
    things.push({ op: 'wait', value: 0, typed, order: 2, did: 'I waited three seconds', key: 'wait' });
    return things.sort((a, b) => a.order - b.order).find((t) => !did.has(t.key));
  }
  // a box for a number, date or time gets one it can hold (and the limits it asks for)
  function whatFits({ takes, from, to, label = '' }, typed, name = '') {
    if (takes === 'number') { const n = Number(typed); return String(Math.min(to ?? Infinity, Math.max(from ?? -Infinity, Number.isFinite(n) ? n : 3))); }
    if (takes === 'date') return from ?? to ?? '2027-02-13';
    if (takes === 'time') return from ?? to ?? '09:30';
    // a box for an email or a phone number gets one, so a button that opens an email isn't called broken
    if (/e-?mail/i.test(`${name} ${label}`)) return 'sam@example.com';
    if (/phone|mobile/i.test(`${name} ${label}`)) return '0400 000 000';
    return typed;
  }
  function typing(object, nth, value) { return { op: 'type', value, object, nth, kind: 'input', typed: value, did: `I typed ${value} in ${object}` }; }

  function report() {
    const buttons = project.screens.flatMap((s) => (s.objects || []).filter((o) => o.kind === 'button' && o.instances?.length).map((o) => [s.name, o.name]));
    const kinds = new Set(project.screens.flatMap((s) => (s.objects || []).map((o) => o.kind)).filter((k) => ['embed', 'photo', 'recorder', 'scanner', 'microbit', 'phonesensors'].includes(k)));
    return {
      // cards look like something to press: worth a word if nothing listens, though they may only be there to read
      quiet: project.screens.flatMap((s) => (s.objects || []).filter((o) => o.kind === 'repeater' && !listened.has(o.name) && !behaviourOf(o, 'opensForm')).map((o) => o.name)),
      idle: (project.functions || []).filter((f) => (f.events || []).some((ev) => ev.actions?.length || ev.children?.length) && !functionUsers(project, f.name).some((where) => where !== f.name) && !project.screens.some((s) => JSON.stringify(s.objects).includes(`${f.name}(`))).map((f) => f.name),
      dead: deadButtons(project),
      problems, early, others: used.size,
      buttons: { all: buttons.length, pressed: buttons.filter((b) => pressed.has(b.join('\0'))).length, missed: buttons.filter(([s, b]) => reachedName(s) && !pressed.has(`${s}\0${b}`)).map(([, b]) => b) },
      screens: { all: project.screens.length, missed: project.screens.filter((s) => !reached.has(s.id)).map((s) => s.name) },
      untried: [...[...kinds].map((k) => DEVICES[k]), ...(project.codes?.length || project.screens.some((s) => (s.objects || []).some((o) => o.kind === 'codebox')) ? ['the code'] : [])],
    };
  }
  function reachedName(name) { return project.screens.some((s) => s.name === name && reached.has(s.id)); }
}

const DO = {
  tick: (rt, i, v) => rt.userChange(i.id, { option: v, on: true }),
  type: (rt, i, v) => rt.typeInto(i.id, v),
  submit: (rt, i) => rt.submit(i.id),
  click: (rt, i) => { rt.press(i.id); rt.release(i.id); if (rt.byId.has(i.id)) rt.click(i.id); },
  drag: (rt, i, to) => { const t = to && rt.instancesOf(to.object)[to.nth]; if (!to || t) rt.dropOnto(i.id, t?.id ?? null); },
  choose: (rt, i, n) => rt.itemClick(i.id, n),
  cell: (rt, i, n) => rt.gridClick(i.id, n, n),
  edit: (rt, i, v) => { const [field, text] = v.split('\0'); rt.userChange(i.id, { edit: { row: 0, field, text } }); },
  change: (rt, i, v) => rt.userChange(i.id, v),
  key: (rt, i, k) => { rt.key(k, true); rt.tick(); rt.key(k, false); },
  wait: (rt) => { for (let n = 0; n < 3; n++) { rt.advance(1000); rt.tick(); } },
};

// The problems, each with its line in the event text it was read from, in order
export const problemsIn = (tried, read) => tried.problems.map((p) => ({ ...p, ...(read.lines[p.eventId ?? p.objectId] || {}) })).sort((a, b) => (a.line || 0) - (b.line || 0));

const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);
const some = (names) => (names.length > 4 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : listed(names));

// What the try did, and what it couldn't: never that the app is right
export function saysTried({ buttons, screens, others, untried, early, quiet = [], idle = [], dead = [] }) {
  const did = [buttons.pressed && (buttons.pressed === buttons.all ? (buttons.all === 1 ? 'pressed the button' : `pressed all ${buttons.all} buttons`) : `pressed ${buttons.pressed} of the ${buttons.all} buttons`), others && 'used the boxes, lists and other controls'].filter(Boolean);
  const not = [buttons.missed.length && `didn’t find a way to press ${some(buttons.missed)}`, screens.missed.length && `didn’t find a way to get to ${some(screens.missed)}`, untried.length && `couldn’t try ${listed(untried)}`].filter(Boolean);
  return `${did.length ? `I ${listed(did)}, and nothing broke.` : 'I opened it, and nothing broke.'}${not.length ? ` I ${listed(not)}.` : ''}${dead.length ? ` Nothing happens when you press ${some(dead.map((d) => d.object))}: ${dead.length === 1 ? 'it has' : 'they have'} no event yet.` : ''}${quiet.length ? ` Nothing happens when you choose something in ${some(quiet)}, in case it should.` : ''}${idle.length ? ` Nothing uses ${some(idle.map((n) => `${n}()`))}, in case it should.` : ''}${early ? ' It’s a big app, so I stopped early.' : ''} That doesn’t prove it does what you wanted, so try it yourself.`;
}
