// What the stage draws for one screen: each copy of each object, with lists and tables given their items.
// A live view of the real instance, so dragging in the Design tab still moves the real thing.
import { behaviourOf } from '../core/behaviours.js';
import { optionalIds } from '../core/form-check.js';
import { tableColumns } from '../core/project.js';

// turned: the ids of the cards that Flip and show their back
export function screenItems(project, sc, turned = null) {
  const listItems = (name) => project.variables.find((v) => v.name === name && Array.isArray(v.value))?.value;
  const withItems = (i) => new Proxy(i, { get: (t, k) => (k === 'items' ? listItems(t.source) : k === 'fields' ? tableColumns(project, t) : t[k]) });
  const optional = sc.objects.some((o) => behaviourOf(o, 'checksForm')) ? optionalIds(sc.objects, sc.objects.flatMap((o) => o.instances.map((i) => ({ id: i.id, name: o.name, kind: o.kind, parent: i.parent, tab: i.tab, tabs: i.tabs })))) : new Set();
  return sc.objects.flatMap((o) => o.instances.map((i) => ({ id: i.id, name: o.name, kind: o.kind, option: !!behaviourOf(o, 'oneChosen'), needed: !!behaviourOf(o, 'mustBeFilledIn'), optional: optional.has(i.id), ...(behaviourOf(o, 'flips') ? { flipped: o.kind === 'container' && !!turned?.has(i.id), taps: behaviourOf(o, 'flips').onTap } : {}), props: o.kind === 'list' || o.kind === 'table' || o.kind === 'repeater' || o.kind === 'grid' || o.kind === 'chart' || ((o.kind === 'dropdown' || o.kind === 'ticklist') && i.source) ? withItems(i) : i })));
}
