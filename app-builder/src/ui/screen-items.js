// What the stage draws for one screen: each copy of each object, with lists and tables given their items.
// A live view of the real instance, so dragging in the Design tab still moves the real thing.
import { behaviourOf } from '../core/behaviours.js';
import { optionalIds } from '../core/form-check.js';
import { menuScreens, withEveryScreen } from '../core/every-screen.js';
import { cardHeight, cardsOf, sampleProps } from '../core/cards.js';
import { startRows, startWords } from '../core/computed.js';
import { liveTexts } from '../core/live-text.js';
import { linkKeys, tableColumns } from '../core/project.js';
import { editBoxes } from '../core/table-view.js';

export const menuLinks = (project, props, at) => menuScreens(project, props).map(({ id, name }) => ({ name, here: id === at }));

// turned: the ids of the cards that Flip and show their back
export function screenItems(project, own, turned = null) {
  const sc = withEveryScreen(project, own);
  const listItems = (name) => startRows(project, name);
  const withItems = (i) => new Proxy(i, { get: (t, k) => (k === 'items' ? listItems(t.source) : k === 'designed' ? (isCards.has(t.id) ? cardOf(t) : null) : k === 'fields' ? tableColumns(project, t) : k === 'boxes' ? editBoxes(t, project.variables.find((v) => v.name === t.source && v.table), tableColumns(project, t), listItems(t.source) || [], (name) => linkKeys(project, name)) : t[k]) });
  // a card someone designed (core/cards.js) shows the first row, and stands for them all: the others are only outlines
  const isCards = new Map(sc.objects.filter((o) => o.kind === 'repeater').flatMap((o) => o.instances.map((i) => [i.id, i])));
  const partsOf = (id) => sc.objects.flatMap((o) => o.instances).filter((i) => i.parent === id);
  const cardOf = (i) => { const parts = partsOf(i.id); return parts.length ? { keys: ['design', ...(listItems(i.source) || []).slice(1, 6).map((_, n) => n)], height: cardHeight(parts) } : null; };
  const live = liveTexts(project, sc);
  const withRow = (o, i, props) => { if (live.has(o.name)) { const text = startWords(project, i.text); return new Proxy(props, { get: (t, k) => (k === 'text' ? text : t[k]) }); } const cards = i.parent && cardsOf(sc, i); const got = cards && sampleProps(project, cards.inst, o.kind, i, listItems(cards.inst.source)); return got ? new Proxy(props, { get: (t, k) => (k in got ? got[k] : t[k]) }) : props; };
  const optional = sc.objects.some((o) => behaviourOf(o, 'checksForm')) ? optionalIds(sc.objects, sc.objects.flatMap((o) => o.instances.map((i) => ({ id: i.id, name: o.name, kind: o.kind, parent: i.parent, tab: i.tab, tabs: i.tabs })))) : new Set();
  return sc.objects.flatMap((o) => o.instances.map((i) => ({ id: i.id, name: o.name, kind: o.kind, ...(isCards.has(i.parent) ? { card: 'design' } : {}), ...(o.home ? { home: o.home } : {}), option: !!behaviourOf(o, 'oneChosen'), needed: !!behaviourOf(o, 'mustBeFilledIn'), asks: !!behaviourOf(o, 'mustBeFilledIn'), blanks: behaviourOf(o, 'hasBlanks'), optional: optional.has(i.id), ...(behaviourOf(o, 'flips') ? { flipped: o.kind === 'container' && !!turned?.has(i.id), taps: behaviourOf(o, 'flips').onTap } : {}), props: withRow(o, i, o.kind === 'menu' ? new Proxy(i, { get: (t, k) => (k === 'links' ? menuLinks(project, t, own.id) : t[k]) }) : o.kind === 'list' || o.kind === 'table' || o.kind === 'repeater' || o.kind === 'gallery' || o.kind === 'map' || o.kind === 'calendar' || o.kind === 'grid' || o.kind === 'chart' || ((o.kind === 'dropdown' || o.kind === 'ticklist') && i.source) ? withItems(i) : i) })));
}
