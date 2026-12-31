// Rules section above Events on the Event Sheet (plans/rules-in-the-sheet/PLAN.md).
// Every rule points directly at the live project setting (never a copy), with:
//   - Collapsible groups (Computed values, On the screen, Must be true, Behaviours)
//   - Quiet cross-links ("Also has N event(s) ↓") when an object has both a rule and an event
//   - Expandable details: Its text, Show the events, Open <Object>, Remove this rule
//   - "+ Add rule" modal for adding filters or behaviours directly from the sheet
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { BEHAVIOURS, newBehaviour } from '../core/behaviours.js';
import { RULE_GROUPS, eventCrossLinks, removeRule, rulesFor } from '../core/sheet-rules.js';

const shutGroups = new Set();
let openRuleId = null;

export function createRulesPanel({ onCommit, onOpenObject, onJumpEvent, onNotify }) {
  const host = h('section', { class: 'rules-pane', 'data-ab': 'rules-pane', 'aria-label': 'Rules' });

  function openAddRule(project, screen) {
    const cardsOrTables = (screen.objects || []).filter((o) => (o.kind === 'repeater' || o.kind === 'table') && o.instances?.[0]?.source);
    const buttons = (screen.objects || []).filter((o) => o.kind === 'button');
    const boxes = (screen.objects || []).filter((o) => ['input', 'dropdown', 'ticklist'].includes(o.kind));
    const items = [
      {
        label: 'Filter rows on Cards or a Table',
        hint: cardsOrTables.length ? `Opens ${cardsOrTables[0].name} in Design to set a where filter` : 'Add Cards or a Table linked to a table first',
        disabled: !cardsOrTables.length,
        run: () => onOpenObject(cardsOrTables[0]),
      },
      {
        label: 'Make sure a box is filled in (MustBeFilledIn)',
        hint: boxes.length ? 'Adds MustBeFilledIn to a form box on this screen' : 'Add a Text input, Dropdown or Tick list first',
        disabled: !boxes.length,
        run: () => pickObjectAndAdd(boxes, 'mustBeFilledIn'),
      },
      {
        label: 'Check a form (ChecksForm)',
        hint: buttons.length ? 'Adds ChecksForm to a button on this screen' : 'Add a Button first',
        disabled: !buttons.length,
        run: () => pickObjectAndAdd(buttons, 'checksForm'),
      },
      {
        label: 'Save a form (SavesForm)',
        hint: buttons.length ? 'Adds SavesForm to a button on this screen' : 'Add a Button first',
        disabled: !buttons.length,
        run: () => pickObjectAndAdd(buttons, 'savesForm'),
      },
      {
        label: 'Open a form (OpensForm)',
        hint: (buttons.length || cardsOrTables.length) ? 'Adds OpensForm to Cards, a Table or a Button' : 'Add Cards, a Table or a Button first',
        disabled: !buttons.length && !cardsOrTables.length,
        run: () => pickObjectAndAdd([...cardsOrTables, ...buttons], 'opensForm'),
      },
    ];
    let dlg;
    const body = h('div', { class: 'rules-add-list' },
      h('p', { class: 'muted small' }, 'Rules work automatically without writing events.'),
      items.map((it) => h('button', {
        type: 'button', class: 'rules-add-opt', disabled: it.disabled || null,
        onclick: () => { dlg.close(); it.run(); },
      }, h('strong', {}, it.label), h('span', { class: 'muted small' }, it.hint))));
    const foot = h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Cancel'));
    dlg = modal('Add a rule', body, foot);
  }

  function pickObjectAndAdd(candidates, behId) {
    const def = BEHAVIOURS[behId];
    const addTo = (obj) => {
      obj.behaviours ||= [];
      if (obj.behaviours.some((b) => b.id === behId)) { onNotify(`${obj.name} already has ${def?.label || behId}.`); return; }
      obj.behaviours.push(newBehaviour(behId));
      openRuleId = null;
      onCommit();
      onNotify(`Added ${def?.label || behId} to ${obj.name}.`);
    };
    if (candidates.length === 1) { addTo(candidates[0]); return; }
    let dlg;
    const body = h('div', { class: 'rules-add-list' },
      candidates.map((o) => h('button', {
        type: 'button', class: 'rules-add-opt',
        onclick: () => { dlg.close(); addTo(o); },
      }, h('strong', {}, o.name))));
    const foot = h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Cancel'));
    dlg = modal(`Which object should get ${def?.label || behId}?`, body, foot);
  }

  function render(project, screen, events) {
    const rules = rulesFor(project, screen);
    const links = eventCrossLinks(rules, events, (screen.objects || []).map((o) => o.name));
    const head = h('div', { class: 'rules-head' },
      h('div', {}, h('h3', {}, 'Rules'), h('p', { class: 'muted small' }, 'These work automatically without events.')),
      h('button', { type: 'button', class: 'btn small', 'data-ab': 'add-rule', onclick: () => openAddRule(project, screen) }, '+ Add rule'));

    const groups = [];
    for (const g of RULE_GROUPS) {
      const list = rules.filter((r) => r.group === g);
      if (!list.length) continue;
      const expanded = !shutGroups.has(g);
      groups.push(h('button', {
        type: 'button', class: 'rules-gh', 'aria-expanded': String(expanded), 'data-ab': `rules-group:${g}`,
        onclick: () => { if (shutGroups.has(g)) shutGroups.delete(g); else shutGroups.add(g); render(project, screen, events); },
      }, `${g} (${list.length})`));

      if (expanded) {
        for (const r of list) {
          const isOpen = openRuleId === r.id;
          const linkedEvents = [...new Set((r.objects || []).flatMap((name) => links.eventsForObject.get(name) || []))];
          const crossBtn = linkedEvents.length
            ? h('button', {
              type: 'button', class: 'rules-xref', 'data-ab': `rule-xref:${r.id}`,
              title: 'Jump to the event below that uses this object',
              onclick: () => onJumpEvent(linkedEvents[0]),
            }, `Also has ${linkedEvents.length === 1 ? '1 event' : `${linkedEvents.length} events`} ↓`)
            : null;

          const card = h('div', { class: 'rule-card', 'data-rule-id': r.id, 'data-ab': 'rule-card' },
            h('div', { class: 'rule-main' },
              h('div', { class: 'rule-top' },
                h('strong', { class: 'rule-title' }, r.title),
                h('span', { class: 'rule-sub muted small' }, r.subtitle),
                crossBtn),
              h('p', { class: 'rule-say' }, r.sentence)),
            h('button', {
              type: 'button', class: 'rule-more', 'aria-expanded': String(isOpen), 'aria-label': `More about ${r.title}`,
              'data-ab': `rule-more:${r.id}`,
              onclick: () => { openRuleId = isOpen ? null : r.id; render(project, screen, events); },
            }, isOpen ? '▾' : '⋯'));

          if (isOpen) {
            const det = h('div', { class: 'rule-det', 'data-ab': 'rule-details' },
              r.text ? h('div', {}, h('div', { class: 'muted small' }, 'Its text'), h('pre', { class: 'rule-code' }, r.text)) : null,
              r.eventsText
                ? h('details', { class: 'rule-evs' },
                  h('summary', {}, 'Show the events'),
                  r.eventsNote ? h('p', { class: 'muted small' }, r.eventsNote) : null,
                  h('pre', { class: 'rule-code' }, r.eventsText))
                : (r.eventsNote ? h('p', { class: 'muted small' }, r.eventsNote) : null),
              h('div', { class: 'btn-row' },
                r.obj ? h('button', { type: 'button', class: 'btn small', 'data-ab': `rule-open:${r.obj.name}`, onclick: () => onOpenObject(r.obj) }, `Open ${r.obj.name}`) : null,
                ['where', 'filter-ctrl', 'behaviour'].includes(r.kind)
                  ? h('button', {
                    type: 'button', class: 'btn small danger', 'data-ab': `rule-remove:${r.id}`,
                    onclick: () => { if (removeRule(project, r)) { openRuleId = null; onCommit(); } },
                  }, 'Remove this rule')
                  : null));
            card.append(det);
          }
          groups.push(card);
        }
      }
    }

    if (!rules.length) {
      groups.push(h('p', { class: 'muted small rules-empty' }, 'No rules on this screen yet. Computed values, filters, self-updating texts, and form behaviours appear here automatically.'));
    }

    host.replaceChildren(head, ...groups);
  }

  return { el: host, render };
}
