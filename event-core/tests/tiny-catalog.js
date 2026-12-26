// A tiny made-up catalog for event-core's own tests: a "lamp" tool with switches and lamps. It belongs to neither App
// Builder nor Site Builder, so the tests prove the engine depends on no tool. It is also the smallest example of what a
// tool provides (README › What a tool provides).
import { EventRuntime } from '../runtime.js';
import { CALL, RETURN } from '../events.js';
import { fmt, compare } from '../expr.js';

const obj = { name: 'target', type: 'object' };
const value = (name = 'value') => ({ name, type: 'expr' });

export const CONDITIONS = {
  starts: { label: 'Page starts', text: 'Page starts', trigger: 'start', params: [] },
  flipped: { label: '{target} is flipped', text: '{target} flipped', trigger: 'clicked', object: 'target', params: [obj] },
  keyDown: { label: '{key} is pressed', text: '{key} pressed', trigger: 'keyDown', keyed: true, params: [{ name: 'key', type: 'key' }] },
  every: { label: 'Every {seconds} seconds', text: 'Every {seconds} s', trigger: 'timer', timer: 'every', params: [value('seconds')] },
  after: { label: 'After {seconds} seconds', text: 'After {seconds} s', trigger: 'timer', timer: 'after', params: [value('seconds')] },
  compare: { label: '{left} {op} {right}', text: '{left} {op} {right}', params: [value('left'), { name: 'op', type: 'operator' }, value('right')], test: (rt, ctx, p) => compare(rt.evalExpr(p.left, ctx), p.op, rt.evalExpr(p.right, ctx)) },
  isOn: { label: '{target} is on', text: '{target}.on', params: [obj], test: (rt, ctx, p) => pick(rt, ctx, p.target, (i) => i.props.on) },
  forEach: { label: 'For each item in {list}', text: 'For each item in {list}', loop: 'each', params: [{ name: 'list', type: 'list' }] },
  repeat: { label: 'Repeat {count} times', text: 'Repeat {count} times', loop: 'repeat', params: [value('count')] },
  arrived: { label: '{table} arrives', text: '{table} arrives', trigger: 'tableLoaded', table: 'table', params: [{ name: 'table', type: 'table' }] },
  once: { label: 'Once while true', text: 'Once while true', once: true, params: [] },
};

export const ACTIONS = {
  set: { label: 'Set {var} to {value}', text: '{var} = {value}', params: [{ name: 'var', type: 'variable' }, value()], run: (rt, ctx, p) => rt.setVar(p.var, rt.evalExpr(p.value, ctx)) },
  add: { label: 'Add {value} to {list}', text: 'Add {value} to {list}', params: [value(), { name: 'list', type: 'list' }], run: (rt, ctx, p) => { const v = rt.evalExpr(p.value, ctx); rt.listChange(p.list, (l) => l.push(v)); } },
  light: { label: 'Turn {target} on', text: 'Light {target}', params: [obj], run: (rt, ctx, p) => rt.each(ctx, p.target, (i) => rt.setProp(i, 'on', true)) },
  label: { label: 'Set {target} label to {value}', text: '{target}.label = {value}', params: [obj, value()], run: (rt, ctx, p) => rt.each(ctx, p.target, (i, c) => rt.setProp(i, 'label', fmt(rt.evalExpr(p.value, c)))) },
  [CALL]: { label: 'Call {fn} {args}', text: '{fn}({args})', params: [{ name: 'fn', type: 'function' }, { name: 'args', type: 'args' }], run: (rt, ctx, p) => rt.callFunction(p.fn, rt.argValues(p.fn, p.args, ctx), ctx) },
  [RETURN]: { label: 'Return {value}', text: 'Return {value}', params: [value()], run: (rt, ctx, p) => rt.setReturn(ctx, rt.evalExpr(p.value, ctx)) },
};

// picks the copies of an object that pass, as a picking condition does
function pick(rt, ctx, name, ok) {
  const passed = rt.pickList(ctx, name).filter(ok);
  ctx.picked.set(name, passed);
  return passed.length > 0;
}

export const CATALOG = { conditions: CONDITIONS, actions: ACTIONS };

// The lamp tool's runtime: lamps start off, with no label
export class LampRuntime extends EventRuntime {
  constructor(project, opts = {}) { super(project, { ...opts, catalog: CATALOG }); }
  instanceProps(od, d) { return { ...super.instanceProps(od, d), on: !!d.on, label: d.label ?? '' }; }
}

// small builders for test projects
let n = 0;
export const ev = (conds = [], actions = [], extra = {}) => ({ id: 'e' + ++n, else: false, conds, actions, children: [], ...extra });
export const project = ({ variables = [], objects = [], events = [], functions = [], allScreens = [], screens } = {}) => ({
  name: 'Lamps',
  variables,
  functions,
  allScreens: { events: allScreens },
  screens: screens || [{ id: 's1', name: 'Home', objects, events }],
});
export const lamp = (name, count = 1) => ({ name, kind: 'lamp', instances: Array.from({ length: count }, (_, i) => ({ id: `${name}${i}`, x: i * 10, y: 0 })) });
