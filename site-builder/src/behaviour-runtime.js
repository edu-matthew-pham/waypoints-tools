// Trusted host adapter: native clicks become the shared engine's clicked trigger.
// The frame itself runs no scripts.
import { EventRuntime } from '../../event-core/runtime.js';
import { SITE_CATALOG } from './core/behaviour.js';
import { behaviourDescription } from './core/behaviour-script.js';
import { bindPageEvents } from './behaviour-dom.js';

export function runPageBehaviour(doc, project, page, onChange, options) {
  const rows = behaviourDescription(project, page);
  let binding, active = null;
  const catalog = { conditions: SITE_CATALOG.conditions, actions: Object.fromEntries(
    Object.entries(SITE_CATALOG.actions).map(([name, entry]) => [name, {...entry, run: (rt, ctx, item) => binding.apply(active, item.index)}])
  ) };
  catalog.actions.fill = { params: [], run: (rt, ctx, item) => binding.apply(active, item.index) }; // an app filling in a form's box: a setting of the box, not an event
  const objects = rows.map(row => ({ name: row.id, kind: 'button', instances: [{ id: row.id }] }));
  const events = rows.map(row => ({ id: row.id, else: false, children: [], conds: [{ type: 'pressed', target: row.id }],
    actions: row.actions.map((a, index) => ({ type: a.type === "match" ? "changeClass" : a.type, index })) }));
  const runtime = new EventRuntime({ variables: [], screens: [{ id: page.id, name: page.name, objects, events }] },
    { catalog, hooks: { onEventRan: id => { active = id; } } });
  runtime.start(page.id);
  binding = bindPageEvents(doc, rows, id => { active = null; runtime.click(id); }, onChange, options);
  return binding;
}
