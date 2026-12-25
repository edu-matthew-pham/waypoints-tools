// Events: the shape of an event sheet, and the checks every tool's sheets share. No DOM, no tool's blocks in here.
//
//   event = { id, else, or?, comment?, conds: [item], actions: [item], children: [event] }
//   item  = { type, ...its params }            type names an entry in the tool's catalog
//
// A catalog is what a tool passes in (README › What a tool provides):
//   { conditions: { type: entry }, actions: { type: entry } }
// Entries are data plus one function each (a condition's test(rt, ctx, item), an action's run(rt, ctx, item)).
// The engine reads only these flags from them:
//   trigger: 'name'   runs the moment that happens (rt.fire(name, occ)); the trigger is the first condition
//   object, keyed, timer ('every' | 'after'), table, message, tag   how a trigger matches what happened
//   loop: 'each' | 'repeat'   a For each / Repeat (each: item.list ?? item.table; repeat: item.count); gives: 'row'
//                             when its loop word is row (a table) rather than item
//   once: true        Trigger once while true
// and params ([{ name, type }]) to find the objects and values an item mentions.
//
// Two block names belong to the engine, because functions do: CALL ('callFunction', params fn and args) and
// RETURN ('setReturn'). A tool that offers functions names its blocks so.

export const CALL = 'callFunction';
export const RETURN = 'setReturn';

export const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 8);
export function newEvent(extra = {}) { return { id: uid('e'), else: false, conds: [], actions: [], children: [], ...extra }; }

export const entryIn = (catalog, kind, type) => (kind === 'cond' ? catalog.conditions : catalog.actions)[type];
export const triggerIn = (catalog, ev) => (ev.conds || []).find((c) => catalog.conditions[c.type]?.trigger);

// every event in a list, sub-events included
export function* allEvents(events) {
  for (const ev of events || []) { yield ev; yield* allEvents(ev.children); }
}

// Structural checks the editor shows as warnings. Returns [{ id, message }].
// inFunction: the events are a function's body (no triggers there: calling it is what starts it).
export function validateSheet(catalog, events, depth = 0, out = [], underTrigger = false, inFunction = false) {
  const { conditions: CONDITIONS, actions: ACTIONS } = catalog;
  let prevOk = false; // can an Else follow the previous event?
  for (const ev of events) {
    if (ev.comment != null) continue;
    const trigs = (ev.conds || []).filter((c) => CONDITIONS[c.type]?.trigger);
    (ev.conds || []).forEach((c) => {
      if (!CONDITIONS[c.type]) out.push({ id: ev.id, message: `Unknown condition "${c.type}"` });
    });
    (ev.actions || []).forEach((a) => {
      if (!ACTIONS[a.type]) out.push({ id: ev.id, message: `Unknown action "${a.type}"` });
    });
    // A catalog whose items are never half-made (Site Builder saves an event only when it's finished) says so with `strict`
    if (catalog.strict) for (const [book, list] of [[CONDITIONS, ev.conds], [ACTIONS, ev.actions]]) for (const it of list || []) for (const p of book[it.type]?.params || []) {
      if (!p.optional && (it[p.name] === undefined || it[p.name] === '')) out.push({ id: ev.id, message: `"${it.type}" needs ${p.name}.` });
    }
    if (trigs.length > 1) out.push({ id: ev.id, message: 'An event can have only one trigger.' });
    if (trigs.length && (ev.conds[0] !== trigs[0])) out.push({ id: ev.id, message: 'The trigger must be the first condition.' });
    if (trigs.length && inFunction) out.push({ id: ev.id, message: "Triggers can't go in a function: calling it is what starts it." });
    else if (trigs.length && depth > 0) out.push({ id: ev.id, message: "Triggers can't go in sub-events." });
    if (!inFunction && (ev.actions || []).some((a) => a.type === RETURN)) out.push({ id: ev.id, message: 'Set return value only works inside a function.' });
    if (ev.else && !prevOk) out.push({ id: ev.id, message: 'Else needs a normal (non-trigger) event right above it.' });
    if (ev.else && trigs.length) out.push({ id: ev.id, message: "An Else event can't have a trigger." });
    const onceAt = (ev.conds || []).findIndex((c) => CONDITIONS[c.type]?.once);
    if (onceAt >= 0 && onceAt !== ev.conds.length - 1) out.push({ id: ev.id, message: 'Trigger once should be the last condition (it only looks at the ones above it).' });
    if (onceAt >= 0 && (trigs.length || underTrigger)) out.push({ id: ev.id, message: 'Trigger once is only needed in events checked every tick. ⚡ events already run once.' });
    if (ev.or) {
      if (trigs.length) out.push({ id: ev.id, message: "An OR event can't contain a trigger (use a separate event calling a function)." });
      if ((ev.conds || []).slice(1).some((c) => CONDITIONS[c.type]?.loop)) out.push({ id: ev.id, message: "In an OR event a loop (For each / Repeat) has to come first: its checks are the ones joined with or." });
      if (onceAt >= 0) out.push({ id: ev.id, message: "An OR event can't contain Trigger once." });
    }
    prevOk = ev.else ? prevOk : trigs.length === 0;
    if (ev.children?.length) validateSheet(catalog, ev.children, depth + 1, out, underTrigger || trigs.length > 0, inFunction);
  }
  return out;
}
