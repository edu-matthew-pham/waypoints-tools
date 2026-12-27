// The guide's data: every block App Builder offers, for "Blocks and event text" (guide/index.html, drawn by
// guide-src/render.mjs). Each block: its add-menu group, whether it is a trigger (⚡), the level it first appears at, its
// help line, and examples in both forms: the block's English wording in pieces (values marked, so the page draws them as
// the editor does) and its event text. The examples are the ones the tests check (src/core/block-examples.js), so the
// guide can't say something App Builder doesn't print. Each example also carries `open`: its Try it app
// (src/core/block-try.js) as App Builder's share-link text, so <App Builder>#open=<open> opens it as the student's own copy.
// (Until 14 Dec 2026 this was tools/export-blocks.mjs, writing a JSON file for the tutorials site's copy of the guide.)
import { CONDITIONS, ACTIONS, entryFor } from '../src/core/catalog.js';
import { COMPONENTS } from '../src/core/components.js';
import { LEVELS } from '../src/edu/features.js';
import { labelParts } from '../src/core/sheet-text.js';
import { lineText, EVENT_TEXT_VERSION } from '../src/core/event-text.js';
import { EXAMPLES, EXAMPLE_SCREENS } from '../src/core/block-examples.js';
import { VERSION } from '../src/version.js';
import { tryApp, tryElse, ELSE_CHECK, ONCE_CHECK, tryNest, SUB_CHECK, AFTER_CHECK } from '../src/core/block-try.js';
import { ONCE } from '../../event-core/event-text.js';
import { encodeApp } from '../src/core/share-link.js';
import { GUIDE_APPS, guideAppText } from '../src/core/guide-apps.js';


// The add menus' own groups (ui/sheet-dialogs.js GROUPS), then a group per kind of object, as the menus list blocks
// under each object.
const MENU = ['Screen', 'System', 'Keyboard', 'Variables', 'Lists', 'Tables', 'Functions'];
const groupOf = (e) => {
  const obj = e.params.find((p) => p.type === 'object');
  if (!obj) return { id: e.category, title: e.category };
  if (!obj.kinds) return { id: 'any', title: 'Any object' };
  const names = obj.kinds.map((k) => COMPONENTS[k]?.label ?? k);
  return { id: obj.kinds.join('-'), title: names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0] };
};
const levelOf = (kind, type) => Number(Object.keys(LEVELS).find((n) => { const list = LEVELS[n][kind]; return !list || list.includes(type); }));

/** { appBuilder, eventText, groups, blocks, sections } for the guide. */
export async function guideData() {
  const blocks = [];
  for (const [kind, table] of [['cond', CONDITIONS], ['act', ACTIONS]]) {
    for (const [type, e] of Object.entries(table)) {
      const examples = [];
      for (const [item] of EXAMPLES[kind].filter(([it]) => it.type === type && !it.not)) {
        const app = tryApp(kind, item); // a small working app (src/core/block-try.js), opened by App Builder's #open= link
        examples.push({
          english: labelParts(kind, item, EXAMPLE_SCREENS).filter((p) => p.text !== ''),
          text: e.once ? `${ONCE} ${lineText(kind, ONCE_CHECK, EXAMPLE_SCREENS)}` : lineText(kind, item, EXAMPLE_SCREENS),
          ...(app ? { open: await encodeApp(app) } : {}),
        });
      }
      if (!examples.length) throw new Error(`${type}: no example in src/core/block-examples.js`);
      const g = groupOf(e);
      blocks.push({ kind, type, group: g.id, groupTitle: g.title, trigger: !!e.trigger, level: levelOf(kind, type), help: e.help || '', label: e.label, template: e.once ? `${ONCE} {condition}` : e.text, examples });
    }
  }
  // object groups in the order of the Add object menu (by their first kind)
  const KIND_ORDER = Object.keys(COMPONENTS);
  const objGroups = [...new Set(blocks.map((b) => b.group).filter((g) => !MENU.includes(g) && g !== 'any'))]
    .sort((a, b) => KIND_ORDER.indexOf(a.split('-')[0]) - KIND_ORDER.indexOf(b.split('-')[0]) || a.length - b.length);
  // Else and Else if: not blocks (an event's Else button adds them), but the guide gives each an entry (Make decisions).
  // `else: true` on an example tells the guide to draw the Else badge before any condition.
  blocks.push(
    { kind: 'cond', type: 'else', group: 'System', groupTitle: 'System', trigger: false, level: levelOf('cond', 'compareVar'), help: '', label: 'Else', template: 'Else',
      examples: [{ else: true, english: [], text: 'Else', open: await encodeApp(tryElse('else')) }] },
    { kind: 'cond', type: 'elseIf', group: 'System', groupTitle: 'System', trigger: false, level: levelOf('cond', 'compareVar'), help: '', label: 'Else, then a condition', template: 'Else if {condition}',
      examples: [{ else: true, english: labelParts('cond', ELSE_CHECK, EXAMPLE_SCREENS), text: `Else if ${lineText('cond', ELSE_CHECK, EXAMPLE_SCREENS)}`, open: await encodeApp(tryElse('elseIf')) }] },
    // not isn't a block: it goes in front of a condition
    { kind: 'cond', type: 'notCheck', group: 'System', groupTitle: 'System', trigger: false, level: levelOf('cond', 'compareVar'), help: '', label: 'not, then a condition', template: 'not {condition}',
      examples: await Promise.all(EXAMPLES.cond.filter(([it]) => it.not).map(async ([item, text]) => ({ english: labelParts('cond', item, EXAMPLE_SCREENS), text, open: await encodeApp(tryApp('cond', item)) }))) },
    // a sub-event (↳) and an event with no conditions: `nest: 'sub'` draws ↳ before the condition, 'always' "(always)"
    { kind: 'cond', type: 'subEvent', group: 'System', groupTitle: 'System', trigger: false, level: levelOf('cond', 'compareVar'), help: '', label: 'Sub-event', template: '### {condition}',
      examples: [{ nest: 'sub', english: labelParts('cond', SUB_CHECK, EXAMPLE_SCREENS), text: `### ${lineText('cond', SUB_CHECK, EXAMPLE_SCREENS)}`, open: await encodeApp(tryNest('sub')) }] },
    // After in a sub-event: the same block, but it counts from the event it's under
    { kind: 'cond', type: 'afterEvent', group: 'System', groupTitle: 'System', trigger: false, level: levelOf('cond', 'compareVar'), help: 'Counts from the ⚡ event it\u2019s under, such as a click. Only what\u2019s under it waits, and changing screen stops the wait.', label: 'After, in a sub-event', template: '### After {seconds} seconds',
      examples: [{ nest: 'sub', english: labelParts('cond', AFTER_CHECK, EXAMPLE_SCREENS), text: `### ${lineText('cond', AFTER_CHECK, EXAMPLE_SCREENS)}`, open: await encodeApp(tryNest('after')) }] },
    { kind: 'cond', type: 'always', group: 'System', groupTitle: 'System', trigger: false, level: 1, help: '', label: '(always)', template: '## Always',
      examples: [{ nest: 'always', english: [], text: '## Always', open: await encodeApp(tryNest('always')) }] },
  );
  const groupIds = [...MENU, 'any', ...objGroups];
  const groups = groupIds.map((id) => ({ id, title: blocks.find((b) => b.group === id)?.groupTitle })).filter((g) => g.title);
  for (const b of blocks) delete b.groupTitle;

  // A section app's events as the guide draws them in blocks: each condition and action's wording in pieces (as
  // labelParts), triggers marked, Else and sub-events kept; functions with their name and parameters.
  const sheetOf = (events, screens) => events.map((e) => ({
    ...(e.else ? { else: true } : {}),
    conds: (e.conds || []).map((c) => ({ trigger: !!entryFor('cond', c.type)?.trigger, english: labelParts('cond', c, screens).filter((p) => p.text !== '') })),
    acts: (e.actions || []).map((a) => labelParts('act', a, screens).filter((p) => p.text !== '')),
    ...(e.children?.length ? { children: sheetOf(e.children, screens) } : {}),
  }));

  // The guide's section apps (src/core/guide-apps.js): event text, blocks, Try it, and a caption for the picture that
  // tools/guide-pictures.mjs draws (<id>.png), saying what was done before it was taken.
  const buttonText = (app, name) => app.screens.flatMap((x) => x.objects).find((o) => o.name === name)?.instances[0].text || name;
  const sections = [];
  for (const [id, { app, steps }] of Object.entries(GUIDE_APPS)) {
    const done = [];
    for (const st of steps) {
      const what = st.click ? `pressing ${buttonText(app, st.click)}` : st.draw ? 'drawing a line' : '';
      const last = done.at(-1);
      if (last && last.what === what) last.n++; else done.push({ what, n: 1 });
    }
    const after = 'After ' + done.map((d) => d.what + (d.n > 1 ? ` ${d.n} times` : '')).join(' and ');
    const blocksOf = { events: sheetOf(app.screens[0].events, app.screens), functions: (app.functions || []).map((f) => ({ name: f.name, params: f.params, events: sheetOf(f.events, app.screens) })) };
    sections.push({ id, text: guideAppText(app), blocks: blocksOf, open: await encodeApp(app), picture: `${id}.png`, after });
  }
  return { appBuilder: VERSION, eventText: EVENT_TEXT_VERSION, groups, blocks, sections };
}
