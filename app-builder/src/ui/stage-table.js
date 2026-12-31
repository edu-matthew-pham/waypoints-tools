// A Table people can sort, search and change while an app runs (core/table-view.js has the rules, component-ui.js draws it).
//   on.input(id, { sort: 'due' })                     a heading was tapped
//   on.input(id, { find: 'saw' })                     something was typed in its search box
//   on.input(id, { edit: { row, field, text } })      a cell was changed: when it's left, or on Enter
// Enter goes down to the next row, and Escape puts back what was there.
import { h } from './dom.js';

export function wireTable(stage) {
  const { el, on } = stage;
  const cellOf = (t) => t.closest?.('.tbl-cell'), idOf = (t) => t.closest('.w').dataset.id;
  const wrong = (cell, words) => {
    cell.classList.toggle('bad', !!words);
    const td = cell.parentElement, old = td.querySelector('.tbl-bad');
    if (!words) { old?.remove(); cell.removeAttribute('aria-invalid'); return; }
    cell.setAttribute('aria-invalid', 'true');
    if (!old) td.append(h('div', { class: 'tbl-bad', role: 'alert' }, words));
  };
  // true if what's in the cell could be kept, or hadn't changed
  function keep(cell) {
    if (cell.validity?.badInput) { wrong(cell, cell.type === 'date' ? 'Put in the whole date' : 'This needs a number'); return false; }
    wrong(cell, '');
    if (cell.value === cell._was) return true;
    cell._was = cell.value;
    on.input?.(idOf(cell), { edit: { row: cell.closest('.tbl-row')._row, field: cell.dataset.field, text: cell.value } });
    return true;
  }
  el.addEventListener('click', (e) => {
    if (stage.pick) return;
    const b = e.target.closest('.tbl-sort');
    if (b) { on.input?.(idOf(b), { sort: b.dataset.field }); return; }
    const clr = e.target.closest('.tbl-clear');
    if (clr) on.input?.(idOf(clr), { clearFilters: true });
  });
  el.addEventListener('input', (e) => { if (e.target.matches('.tbl-find')) on.input?.(idOf(e.target), { find: e.target.value }); });
  el.addEventListener('change', (e) => { const c = cellOf(e.target); if (c?.tagName === 'SELECT') keep(c); });
  el.addEventListener('focusout', (e) => {
    const c = cellOf(e.target);
    const table = c?.closest('.tbl');
    if (!table || table._drawing || c.tagName === 'SELECT') return;
    if (!keep(c)) { c.value = c._was; wrong(c, ''); }
  });
  // before the stage's own keys: none of these are the app's
  el.addEventListener('keydown', (e) => {
    const c = cellOf(e.target);
    if (!c && !e.target.matches?.('.tbl-find, .tbl-sort')) return;
    e.stopImmediatePropagation();
    if (stage.pick || !c || c.tagName === 'SELECT' || e.isComposing) return;
    if (e.key === 'Escape') { c.value = c._was; wrong(c, ''); e.preventDefault(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!keep(c)) return;
    const cells = [...c.closest('tbody').querySelectorAll('.tbl-cell')].filter((x) => x.dataset.field === c.dataset.field), next = cells[cells.indexOf(c) + (e.shiftKey ? -1 : 1)];
    if (next) { next.focus(); next.select?.(); } else c.blur();
  });
  el.addEventListener('keyup', (e) => { if (e.target.closest?.('.tbl-cell, .tbl-find, .tbl-sort')) e.stopImmediatePropagation(); });
}
