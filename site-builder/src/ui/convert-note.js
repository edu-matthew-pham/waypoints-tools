// Summary note shown at the top of "This page" after turning a typed page into built parts.
// Lists what stayed as Custom HTML and why (mistakes clearly marked), any pictures that need a description,
// and buttons to go back to the typed page or dismiss the note.
import { h } from './dom.js';

export const CONVERT_NOTE_CSS = `.convert-note { margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: var(--radius); background: var(--bg); font-size: .929rem; line-height: 1.45; }
.convert-note p { margin: 0 0 6px; }
.convert-note .convert-title { font-weight: 700; color: var(--ink); }
.convert-note .convert-sub { color: var(--muted); }
.convert-note .convert-head { margin: 8px 0 4px; font-weight: 600; color: var(--ink); }
.convert-list { list-style: none; margin: 0 0 6px; padding: 0; display: grid; gap: 4px; }
.convert-list button { width: 100%; padding: 5px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--panel); text-align: left; font-size: .929rem; line-height: 1.4; }
.convert-list .convert-mistake button { border-color: #d9a441; background: #fff9eb; }
.convert-list .convert-where { font-weight: 600; color: var(--ink); }
.convert-list .convert-mistake .convert-where { color: #8a4b00; }
.convert-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }`;

export function convertNote(report, { onPick, onBack, onDismiss }) {
  const { fromName = 'the typed page', parts = 0, kept = [], needsAlt = [] } = report;
  const clean = !kept.length && !needsAlt.length;
  const title = !parts && kept.length
    ? `None of ${fromName} matched Site Builder’s parts, so it’s in a Custom HTML block.`
    : clean
      ? `Turned ${fromName} into parts — everything matched.`
      : `Turned ${fromName} into parts.`;
  const hasMistake = kept.some((k) => k.mistake);

  const keptSection = kept.length ? [
    h('p', { class: 'convert-head' }, kept.length === 1 ? '1 bit stayed as Custom HTML:' : `${kept.length} bits stayed as Custom HTML:`),
    h('ul', { class: 'convert-list', 'data-list': 'kept' }, ...kept.map((item) => {
      const where = [item.line ? `Line ${item.line}` : '', item.tag && item.tag !== 'html' ? `(<${item.tag}>)` : ''].filter(Boolean).join(' ');
      return h('li', { class: item.mistake ? 'convert-mistake' : null },
        h('button', { type: 'button', 'data-pick-part': item.id, onclick: () => onPick?.(item.id) },
          where && h('span', { class: 'convert-where' }, where + ': '),
          item.reason));
    })),
    hasMistake ? h('p', { class: 'convert-sub' }, `Fix a mistake on ${fromName} and turn it into parts again if you’d like.`) : '',
  ] : [];

  const altSection = needsAlt.length ? [
    h('p', { class: 'convert-head' }, needsAlt.length === 1 ? '1 picture needs a description (alt text):' : `${needsAlt.length} pictures need a description (alt text):`),
    h('ul', { class: 'convert-list', 'data-list': 'needs-alt' }, ...needsAlt.map((item) =>
      h('li', {}, h('button', { type: 'button', 'data-pick-part': item.id, onclick: () => onPick?.(item.id) },
        h('span', { class: 'convert-where' }, item.line ? `Line ${item.line}: ` : ''),
        `${item.picture} — add alt text in Settings`)))),
  ] : [];

  return h('aside', { class: 'convert-note', role: 'region', 'aria-label': 'Turned into parts' },
    h('p', { class: 'convert-title' }, title),
    h('p', { class: 'convert-sub' }, `${fromName} is still here if you need it. This page isn’t in the navbar’s menu yet.`),
    ...keptSection,
    ...altSection,
    h('div', { class: 'convert-actions' },
      h('button', { type: 'button', 'data-do': 'convert-back', onclick: () => onBack?.() }, `Go back to ${fromName}`),
      h('button', { type: 'button', class: 'quiet', 'data-do': 'convert-dismiss', onclick: () => onDismiss?.() }, 'Dismiss')));
}
