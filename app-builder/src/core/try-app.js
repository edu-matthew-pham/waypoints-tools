// Tries an app the way someone new to it would, before the AI window says "Ready" (site-builder/plans/site-and-app-ai-plan.md, part 1).
// Reading an app isn't enough: ChatGPT's first apps read with no mistakes and then added nothing when Add was pressed.
//
//   tryApp(project) -> { problems, buttons: { pressed, all, missed }, screens: { all, missed }, others, untried, early }
//     problems  [{ eventId, did, message }]   what broke, and what was being done. Mistakes that show without running it
//               come first (look-over.js): no did, and an objectId in place of the eventId if it's about an object
//     others    how many boxes, lists and other things were used
//     untried   what this can't stand in for: a camera, a microphone, a web page…
//     early     true when it ran out of time (a very big app)
//
// It uses each screen three times, with the text boxes empty, then with 3 in them, then with Sam. It gets to a screen the way a
// person would, by pressing something that goes there, so a results screen isn't opened before there are any results.
// It runs a copy with nothing plugged in: no sound, downloads, links or storage. It can't tell a wrong answer from a right one.
import { Runtime } from './runtime.js';
import { lookOver } from './look-over.js';
import { CONDITIONS } from './catalog.js';
import { dropdownOptions, tabNames } from './components.js';
import { fmt, isRecord } from '../../../event-core/expr.js';

const TYPED = ['', '3', 'Sam'];
const LISTS = new Set(['list', 'table', 'repeater']);
const DEVICES = { embed: 'the web page', photo: 'the camera', recorder: 'the microphone', video: 'the video', sound: 'the sound' };
const LONGEST = 1500, MOST = 6000; // milliseconds and actions, so a big app can't hold the window up
// What the engine says when a device or page isn't there: that's this try, not the app
const NOT_THERE = /camera isn't on yet|couldn't take a photo|hasn't sent \S+ yet|nothing has been drawn or taken/;

function everyEvent(events, fn) { for (const ev of events || []) { fn(ev); everyEvent(ev.children, fn); } }

export function tryApp(project, { now = () => Date.now() } = {}) {
  const stopAt = now() + LONGEST, problems = [], seen = new Set(), pressed = new Set(), used = new Set(), reached = new Set();
  let actions = 0, early = false;
  const nameOf = (id) => project.screens.find((s) => s.id === id)?.name;

  // what the events listen to: a Text or Image is only worth clicking if something happens
  const listened = new Set(), clickedBy = new Map(), keys = new Set(), groups = new Map((project.groups || []).map((g) => [g.name, g.members || []]));
  for (const sheet of [...project.screens, project.allScreens || {}]) everyEvent(sheet.events, (ev) => {
    for (const c of ev.conds || []) {
      if (c.type === 'onItemClicked') { clickedBy.set(ev.id, c.target); everyEvent(ev.children, (e) => clickedBy.set(e.id, c.target)); }
      if (c.target && CONDITIONS[c.type]?.trigger) for (const name of groups.get(c.target) || [c.target]) listened.add(name);
      if (['onKey', 'onKeyUp', 'keyHeld'].includes(c.type) && c.key && c.key !== 'any') keys.add(c.key);
    }
  });

  const add = (eventId, message, did) => {
    const same = `${eventId} ${message.replace(/"[^"]*"/, '')}`; // the same slip with 3 and with Sam is one problem
    if (NOT_THERE.test(message) || seen.has(same)) return;
    seen.add(same);
    const list = clickedBy.get(eventId) || 'SongTable', from = project.screens.flatMap((s) => s.objects || []).find((o) => o.name === list)?.instances[0]?.source || 'Songs';
    const more = /^index only works inside/.test(message) ? `. For the row that was clicked, use indexOf(${from}, ${list}.clickedItem).` : '';
    problems.push({ eventId, did, message: message + more });
  };

  for (const p of lookOver(project)) problems.push({ ...p, did: null });

  // One run of the app from its first screen. do(action) works the same each time, so a run can be done again to get back to a screen
  function open() {
    let ran = null; const wrote = new Map(), said = new Set();
    const hooks = { onEventRan: (id) => { ran = id; }, onWrite: (name) => wrote.set(name, ran) };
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
      try { DO[a.op](rt, inst, a.value); rt.tick(); if (rt.pendingDialog) rt.confirmDialog(rt.pendingDialog.tag, a.typed); } catch (e) { add(null, e?.message || String(e), a.did); }
      look(a.did);
    };
    try { rt.start(); rt.tick(); } catch (e) { add(null, e?.message || String(e), 'the app opened'); }
    look('the app opened');
    return { rt, act };
  }

  for (const typed of TYPED) {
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
      for (const id of ways.keys()) reached.add(id);
      if (early) break;
    }
    if (early) break;
  }
  return report();

  // The next thing to use on this screen: fill the boxes, then each control once, then the other tabs
  function nextFor(rt, did, typed) {
    const things = [];
    for (const inst of rt.allInstances) {
      if (!rt.isEffectivelyVisible(inst) || inst.props.disabled) continue;
      const nth = rt.instancesOf(inst.object).indexOf(inst); if (nth > 5) continue; // a few copies stand for the rest
      const put = (op, value, words, order = 1) => things.push({ op, value, object: inst.object, nth, kind: inst.kind, typed, order, did: words, key: [op, inst.object, nth, value].join('\0') });
      const { object, kind, props } = inst;
      if (kind === 'input') { if (typed && !String(props.text ?? '')) return { ...typing(object, nth, typed), key: `type\0${object}\0${nth}\0${did.size}` }; put('submit', '', `I pressed Enter in ${object}`); }
      else if (kind === 'button') put('click', '', `I pressed ${object}`);
      else if (LISTS.has(kind)) { if (rt.viewItems(inst)?.length) put('choose', 0, `I chose the first item in ${object}`); }
      else if (kind === 'grid') put('cell', 0, `I pressed the first square in ${object}`);
      else if (kind === 'dropdown') { const all = dropdownOptions(props, rt.globals.get(props.source), rt.tables.get(props.source)?.map((f) => f.name)); for (const o of new Set([all.at(-1), all[0]])) if (o !== undefined) put('change', o, `I chose ${o} in ${object}`); }
      else if (kind === 'toggle') for (const on of [true, false]) put('change', on, `I switched ${object} ${on ? 'on' : 'off'}`);
      else if (kind === 'slider' || kind === 'lineargraph') for (const n of [props.max ?? 5, props.min ?? -5]) put('change', n, `I moved ${object} to ${n}`);
      else if (kind === 'drawing') put('change', 1, `I drew on ${object}`);
      else if (kind === 'tabs') for (const t of tabNames(props.tabs)) put('change', t, `I opened the ${t} tab`, 3);
      else if (listened.has(object) && !DEVICES[kind]) put('click', '', `I clicked ${object}`);
    }
    for (const key of keys) things.push({ op: 'key', value: key, typed, order: 2, did: `I pressed the ${key} key`, key: `key\0${key}` });
    things.push({ op: 'wait', value: 0, typed, order: 2, did: 'I waited three seconds', key: 'wait' });
    return things.sort((a, b) => a.order - b.order).find((t) => !did.has(t.key));
  }
  function typing(object, nth, value) { return { op: 'type', value, object, nth, kind: 'input', typed: value, did: `I typed ${value} in ${object}` }; }

  function report() {
    const buttons = project.screens.flatMap((s) => (s.objects || []).filter((o) => o.kind === 'button' && o.instances?.length).map((o) => [s.name, o.name]));
    const kinds = new Set(project.screens.flatMap((s) => (s.objects || []).map((o) => o.kind)).filter((k) => ['embed', 'photo', 'recorder'].includes(k)));
    return {
      problems, early, others: used.size,
      buttons: { all: buttons.length, pressed: buttons.filter((b) => pressed.has(b.join('\0'))).length, missed: buttons.filter(([s, b]) => reachedName(s) && !pressed.has(`${s}\0${b}`)).map(([, b]) => b) },
      screens: { all: project.screens.length, missed: project.screens.filter((s) => !reached.has(s.id)).map((s) => s.name) },
      untried: [...kinds].map((k) => DEVICES[k]),
    };
  }
  function reachedName(name) { return project.screens.some((s) => s.name === name && reached.has(s.id)); }
}

const DO = {
  type: (rt, i, v) => rt.typeInto(i.id, v),
  submit: (rt, i) => rt.submit(i.id),
  click: (rt, i) => { rt.press(i.id); rt.release(i.id); if (rt.byId.has(i.id)) rt.click(i.id); },
  choose: (rt, i, n) => rt.itemClick(i.id, n),
  cell: (rt, i, n) => rt.gridClick(i.id, n, n),
  change: (rt, i, v) => rt.userChange(i.id, v),
  key: (rt, i, k) => { rt.key(k, true); rt.tick(); rt.key(k, false); },
  wait: (rt) => { for (let n = 0; n < 3; n++) { rt.advance(1000); rt.tick(); } },
};
