// Settings → Behaviours: what's attached to the picked part, which other parts share it, and a button for each one it could have.
// The list comes from core/behaviours.js.
import { h } from './dom.js';
import { BEHAVIOURS, addBehaviour, behaviourOn, behavioursFor, changeClass, chooseAtStart, chosenAtStart, joinSet, leaveSet, membersOf, removeBehaviour } from '../core/behaviours.js';
import { shows } from '../core/levels.js';
import { find, walk } from '../core/tree.js';
import { TYPES } from '../core/types.js';
import { commit, page, say, state } from '../state.js';

const nameOf = (n) => n.props.label || n.props.text || TYPES[n.type].label;
const same = (b) => (page().behaviours || []).find((x) => x.id === b.id && x.class === b.class); // after undo it's a new object

export function behaviourSection(node, redraw) {
  const suits = behavioursFor(node.type), can = shows(state.set, 'behaviours');
  const on = suits.filter((d) => behaviourOn(page(), node, d.id)), off = can ? suits.filter((d) => !on.includes(d)) : [];
  if (!on.length && !off.length) return '';
  const change = (fn, message, focus) => { commit(fn, { message }); redraw(); document.querySelector(focus)?.focus(); };
  return h('fieldset', { class: 'field behaviours' }, h('legend', {}, 'Behaviours'),
    ...on.map((d) => card(d, behaviourOn(page(), node, d.id))),
    ...off.map((d) => h('div', {}, h('button', { type: 'button', 'data-do': 'add-behaviour', 'data-behaviour': d.id,
      onclick: () => change(() => addBehaviour(page(), find(page(), node.id).node, d.id), `Added ${d.label}.`, '[data-do=remove-behaviour]') }, `+ ${d.label}`), h('p', { class: 'hint' }, d.hint))));

  function card(d, b) {
    const parts = [...walk(page())].map((f) => f.node).filter((n) => d.suits.includes(n.type)), members = membersOf(page(), b), open = members.filter((n) => n.props.open === 'yes');
    const label = TYPES[node.type].label, input = h('input', { type: 'text', name: 'behaviour-class', value: b.class, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      onchange: () => { let wrong = ''; const to = input.value.trim().replace(/^\./, ''); commit(() => { wrong = changeClass(page(), same(b), to); }); if (wrong) say(wrong); redraw(); } });
    return h('div', { class: 'beh', 'data-has': d.id },
      h('div', { class: 'beh-top' }, h('strong', {}, d.label), h('button', { type: 'button', 'data-do': 'remove-behaviour', 'aria-label': `Remove ${d.label} from class ${b.class}`,
        onclick: () => change(() => removeBehaviour(page(), same(b)), `Removed ${d.label}.`, '[data-do=add-behaviour]') }, 'Remove')),
      h('p', { class: 'hint' }, d.hint),
      h('label', { class: 'field' }, 'On class', input),
      h('div', { role: 'group', 'aria-label': `Which ones are in class ${b.class}` }, ...parts.map((n) => {
        const other = behaviourOn(page(), n, d.id), mine = other === b;
        return h('label', { class: 'beh-part' }, h('input', { type: 'checkbox', checked: mine, disabled: !!other && !mine, 'data-member': n.id,
          onchange: () => { const at = `[data-member="${CSS.escape(n.id)}"]`; change(() => { const x = find(page(), n.id).node; if (mine) leaveSet(x, b); else joinSet(x, b); }, mine ? `Took class ${b.class} off ${nameOf(n)}.` : `Gave ${nameOf(n)} class ${b.class}.`, at); } }),
        h('span', {}, nameOf(n), other && !mine ? h('small', {}, ` (in .${other.class})`) : ''));
      })),
      d.id === 'oneChosen' ? h('label', { class: 'field' }, 'Starts with', h('select', { name: 'starts-chosen',
        onchange: (e) => { const to = e.target.value; change(() => chooseAtStart(page(), same(b), to && find(page(), to).node), to ? `${nameOf(find(page(), to).node)} starts chosen.` : 'None starts chosen.', '[name=starts-chosen]'); } },
        h('option', { value: '' }, 'None chosen'), ...members.map((n) => h('option', { value: n.id, selected: chosenAtStart(page(), b)[0] === n }, nameOf(n))))) : '',
      members.length < 2 ? h('p', { class: 'hint', 'data-note': 'one' }, `It needs another ${label} in the same class to do anything.`) : '',
      open.length > 1 ? h('p', { class: 'hint', 'data-note': 'open' }, `Only one can start open, so that’s the first: ${nameOf(open[0])}.`) : '',
      h('p', { class: 'hint' }, d.help),
      d.id === 'oneChosen' ? h('p', { class: 'hint' }, 'To change its look, write CSS for ', h('code', {}, `button.${b.class}.chosen`), '.') : '');
  }
}
