// "How it works" reading view beside Blocks and Text on the Events tab (plans/rules-in-the-sheet/PLAN.md).
// Deterministic plain-English read-through of every rule and event in the app, with no AI.
import { h } from './dom.js';
import { copyText } from './event-text-view.js';
import { RULE_GROUPS, howItWorks } from '../core/sheet-rules.js';

export function createHowItWorks({ onNotify }) {
  const host = h('div', { class: 'how-pane', 'data-ab': 'how-pane', hidden: true });

  function render(project) {
    const doc = howItWorks(project);
    const copyBtn = h('button', {
      type: 'button', class: 'btn', 'data-ab': 'how-copy',
      onclick: async () => onNotify((await copyText(doc.markdown)) ? 'Copied “How it works”.' : 'Couldn’t copy.'),
    }, 'Copy for your AI chat');

    const rulesBlocks = [];
    for (const g of RULE_GROUPS) {
      const list = doc.rules.filter((r) => r.group === g);
      if (!list.length) continue;
      rulesBlocks.push(
        h('h4', { class: 'how-sub' }, g),
        h('ul', { class: 'how-list' }, list.map((r) => h('li', {}, `${r.sentence}.`))));
    }
    if (!rulesBlocks.length) rulesBlocks.push(h('p', { class: 'muted small' }, 'No rules yet.'));

    const eventBlocks = doc.sections.length
      ? doc.sections.map((sec) => h('div', { class: 'how-sec' },
        h('h4', { class: 'how-sub' }, sec.title),
        h('ul', { class: 'how-list' }, sec.lines.map((l) => (
          l.comment
            ? h('li', { class: 'how-comment' }, l.comment)
            : h('li', { style: `margin-left:${l.depth * 18}px` }, l.say)
        )))))
      : [h('p', { class: 'muted small' }, 'No events yet.')];

    host.replaceChildren(
      h('div', { class: 'how-bar' },
        h('p', { class: 'muted small' }, 'The whole app to read, not to change. Made straight from your rules and events, with no AI.'),
        copyBtn),
      h('h3', { class: 'how-h' }, 'Rules'),
      ...rulesBlocks,
      h('h3', { class: 'how-h' }, 'Events'),
      ...eventBlocks);
  }

  return { el: host, render };
}
