// Events: the shape of an event sheet, and the checks every tool's sheets share. No DOM, no tool's blocks in here.
//
//   event = { id, else, or?, comment?, conds: [item], actions: [item], children: [event] }
//   item  = { type, ...its params }            type names an entry in the tool's catalog
//           a condition can also have not: true   it passes when the condition doesn't (canBeNot)
//
// A catalog is what a tool passes in (README › What a tool provides):
//   { conditions: { type: entry }, actions: { type: entry } }
// Entries are data plus one function each (a condition's test(rt, ctx, item), an action's run(rt, ctx, item)).
// The engine reads only these flags from them:
//   trigger: 'name'   runs the moment that happens (rt.fire(name, occ)); the trigger is the first condition
//   object, keyed, timer ('every' | 'after'; 'after' can also go under an event that runs once, and waits from there), table, message, tag, onto   how a trigger matches what happened
//   loop: 'each' | 'repeat'   a For each / Repeat (each: item.list ?? item.table; repeat: item.count); gives: 'row'
//                             when its loop word is row (a table) rather than item
//   once: true        Trigger once while true
//   always: true      a condition that always passes (Every tick)
// and params ([{ name, type }]) to find the objects and values an item mentions.
//
// Three block names belong to the engine, because functions do: CALL ('callFunction', params fn and args),
// RETURN ('setReturn') and NAME_IT ('nameValue', params name and value: a value of the function's own, functions.js:
// localNames). A tool that offers functions names its blocks so.

export const CALL = 'callFunction';
export const RETURN = 'setReturn';
export const NAME_IT = 'nameValue';

export const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 8);
export function newEvent(extra = {}) { return { id: uid('e'), else: false, conds: [], actions: [], children: [], ...extra }; }

export const entryIn = (catalog, kind, type) => (kind === 'cond' ? catalog.conditions : catalog.actions)[type];
export const triggerIn = (catalog, ev) => (ev.conds || []).find((c) => catalog.conditions[c.type]?.trigger);

// Does this event run at a moment (a trigger) or once for each stretch (Once while), and not on every tick? Only then can
// an After go anywhere under it: under a condition that's looked at every tick, a new wait would start every tick.
export const runsOnce = (catalog, ev) => (ev.conds || []).some((c) => catalog.conditions[c.type]?.trigger || catalog.conditions[c.type]?.once);
export const isAfter = (catalog, c) => catalog.conditions[c?.type]?.timer === 'after';
export const NOT_ONCE = 'This would start a new wait many times a second. Put After under a ⚡ event, or under one with Trigger once while true.';
export const EVERY_INSIDE = "Every can't go in a sub-event: each time the event above ran, it would add another that never stops. Use After, or give Every an event of its own.";
export const WAIT_IN_FUNCTION = "A function can't wait. Put After under the event that calls it.";

// Can `not` go in front of this condition? Only a plain condition has an opposite: a trigger, a loop and Once while don't, and
// "not Every tick" would never run.
export const canBeNot = (entry) => !!entry && !entry.trigger && !entry.loop && !entry.once && !entry.always;
export const NOT_A_CHECK = "not can only go in front of a plain condition. This isn't one: it says when or how often the event runs.";

// Is this event, somewhere in events, under one that runs once?
export function underOnce(catalog, events, target, once = false) {
  for (const ev of events || []) {
    if (ev === target) return once;
    const r = underOnce(catalog, ev.children, target, once || runsOnce(catalog, ev));
    if (r !== null) return r;
  }
  return null;
}

// every event in a list, sub-events included
export function* allEvents(events) {
  for (const ev of events || []) { yield ev; yield* allEvents(ev.children); }
}

// Structural checks the editor shows as warnings. Returns [{ id, message }].
// inFunction: the events are a function's body (no triggers there: calling it is what starts it).
// once: these events are under one that runs once (runsOnce), so an After can go here.
export function validateSheet(catalog, events, depth = 0, out = [], underTrigger = false, inFunction = false, once = underTrigger) {
  const { conditions: CONDITIONS, actions: ACTIONS } = catalog;
  let prevOk = false; // can an Else follow the previous event?
  for (const ev of events) {
    if (ev.comment != null) continue;
    const trigs = (ev.conds || []).filter((c) => CONDITIONS[c.type]?.trigger);
    (ev.conds || []).forEach((c) => {
      if (!CONDITIONS[c.type]) out.push({ id: ev.id, message: `Unknown condition "${c.type}"` });
      else if (c.not && !canBeNot(CONDITIONS[c.type])) out.push({ id: ev.id, message: NOT_A_CHECK });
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
    const timer = trigs.length ? CONDITIONS[trigs[0].type].timer : null;
    if (trigs.length && inFunction) out.push({ id: ev.id, message: timer === 'after' ? WAIT_IN_FUNCTION : "Triggers can't go in a function: calling it is what starts it." });
    else if (trigs.length && depth > 0) {
      if (timer === 'every') out.push({ id: ev.id, message: EVERY_INSIDE });
      else if (timer !== 'after') out.push({ id: ev.id, message: "Triggers can't go in sub-events. Only After can." });
      else if (!once) out.push({ id: ev.id, message: NOT_ONCE });
    }
    if (!inFunction && (ev.actions || []).some((a) => a.type === RETURN)) out.push({ id: ev.id, message: 'Set return value only works inside a function.' });
    if (ev.else && !prevOk) out.push({ id: ev.id, message: 'Else needs a normal (non-trigger) event right above it.' });
    if (ev.else && trigs.length) out.push({ id: ev.id, message: "An Else event can't have a trigger." });
    const onceAt = (ev.conds || []).findIndex((c) => CONDITIONS[c.type]?.once);
    if (onceAt >= 0 && onceAt !== ev.conds.length - 1) out.push({ id: ev.id, message: 'Trigger once should be the last condition (it only looks at the ones above it).' });
    if (onceAt >= 0 && (trigs.length || underTrigger)) out.push({ id: ev.id, message: 'Trigger once is only needed in events checked every tick. ⚡ events already run once.' });
    if (ev.or) {
      if ((ev.conds || []).slice(1).some((c) => CONDITIONS[c.type]?.loop)) out.push({ id: ev.id, message: "In an OR event a loop (For each / Repeat) has to come first: its conditions are the ones joined with or." });
      if (onceAt >= 0) out.push({ id: ev.id, message: "An OR event can't contain Trigger once." });
    }
    prevOk = ev.else ? prevOk : trigs.length === 0;
    if (ev.children?.length) validateSheet(catalog, ev.children, depth + 1, out, underTrigger || trigs.length > 0, inFunction, once || runsOnce(catalog, ev));
  }
  return out;
}
