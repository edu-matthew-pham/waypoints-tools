// "Use a Google Sheet": the window that connects a table to a sheet, in three steps (plans/online-data-plan.md).
//   1. share a separate spreadsheet, paste its link and check it   2. match its headings to fields   3. a form (optional)
// Nothing in the app changes until the last step: onDone gets { sheet, chosen, form, prototype }, ready for useSource
// (core/online-source.js). Checking uses an ordinary request only, without the maker's Google sign-in, so a private sheet
// can't look shared.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { nameProblem } from '../core/rename.js';
import { readSheetLink, sheetPage, readFormLink, checkSheet, suggestFields, unfilledFields, OnlineProblem, MAX_ROWS, PROTOTYPE_NOTE } from '../core/online-source.js';
import { copyText } from './event-text-view.js';
import { madeUpRows, rowsToPaste } from '../core/made-up-rows.js';
import { askSheet, canAsk } from '../online-loader.js';

const listed = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const oneOf = (table) => { const t = table.toLowerCase(); return /[^s]s$/.test(t) ? t.slice(0, -1) : 'row'; }; // Fixtures -> fixture

const askHere = async (sheet) => { if (!canAsk()) throw new OnlineProblem('folder'); return askSheet(sheet); };

export function openOnlineSetup({ table, ask = askHere, onDone }) {
  const link = h('input', { class: 'ctl', type: 'url', id: 'online-link', autocomplete: 'off', spellcheck: 'false', 'data-ab': 'online-link', 'aria-describedby': 'online-problem',
    value: table.source?.id ? sheetPage(table.source) : '' });
  const sure = h('input', { type: 'checkbox', 'data-ab': 'online-sure' });
  const say = h('p', { class: 'online-problem', id: 'online-problem', role: 'alert', 'data-ab': 'online-problem' });
  const head = h('div', { class: 'online-step' }), body = h('div', { class: 'online-body' }), foot = h('div', { class: 'online-foot' });
  let sheet = null, answer = null, chosen = [], closed = false, prototype = false;
  // Offered only when a sheet turns out to be a form's own answers
  const madeUp = h('input', { type: 'checkbox', 'data-ab': 'online-made-up' });
  const offer = h('div', { class: 'online-warn', hidden: true, 'data-ab': 'online-prototype' },
    h('p', {}, h('strong', {}, 'Just trying an idea?'), ' You can use a form’s answers for a quick prototype. Each answer goes straight into your app, and anyone can see it. Nobody checks it first.'),
    h('label', { class: 'online-sure' }, madeUp, h('span', {}, 'This is a prototype. Every answer is made up, and always will be.')));

  const btn = (label, name, fn, primary) => h('button', { class: 'btn' + (primary ? ' primary' : ''), type: 'button', 'data-ab': 'online-' + name, onclick: fn }, label);
  const show = (n, title, parts, buttons) => {
    say.textContent = '';
    head.replaceChildren(h('h3', { tabindex: '-1' }, title), h('span', { class: 'muted' }, `Step ${n} of 3`));
    body.replaceChildren(...parts.filter(Boolean));
    foot.replaceChildren(h('span', { class: 'spacer' }), ...buttons);
    head.firstChild.focus();
  };

  // Ask Google. `again`: from step 2, keeping the names already typed. A problem goes beside the button that was pressed.
  const check = async (button, again) => {
    say.textContent = '';
    const word = button.textContent, controls = [link, sure, ...body.querySelectorAll('input, select'), ...foot.querySelectorAll('button')], were = controls.map((c) => c.disabled);
    try {
      const next = again ? sheet : readSheetLink(link.value);
      button.textContent = 'Checking…'; controls.forEach((c) => { c.disabled = true; });
      const got = await ask(next);
      if (closed) return;
      checkSheet(got, { prototype });
      const named = new Map(chosen.map((c) => [c.heading, c]));
      sheet = next; answer = got;
      chosen = suggestFields(got, table).map((c) => (again && named.has(c.heading) ? { ...c, name: named.get(c.heading).name, type: c.type === 'number' ? named.get(c.heading).type : 'text' } : c));
      match();
    } catch (e) {
      if (!(e instanceof OnlineProblem)) throw e;
      if (closed) return;
      say.textContent = e.message;
      if (!again) offer.hidden = e.code !== 'answers';
    } finally {
      button.textContent = word; controls.forEach((c, i) => { c.disabled = were[i]; });
      if (say.textContent && button.isConnected) button.focus();
    }
  };

  // ---------- 1 ----------
  const paste = () => {
    const go = btn('Check the sheet', 'check', () => check(go), true);
    const ready = () => { go.disabled = !sure.checked; };
    sure.onchange = ready;
    madeUp.onchange = () => { prototype = madeUp.checked; };
    link.oninput = () => { sure.checked = madeUp.checked = prototype = false; offer.hidden = true; say.textContent = ''; ready(); }; // another sheet needs its own look
    link.onkeydown = (e) => { if (e.key === 'Enter' && sure.checked && !go.disabled) check(go); };
    const copyRows = btn('Copy made-up rows to paste in', 'made-up-rows', async () => {
      copyRows.textContent = (await copyText(rowsToPaste(table, madeUpRows(table)))) ? 'Copied: paste into cell A1' : 'Couldn’t copy';
    });
    copyRows.classList.add('small');
    show(1, 'Use a Google Sheet', [
      h('div', { class: 'online-fit', 'data-ab': 'online-fit' },
        h('p', {}, h('strong', {}, 'Good for:'), ' a list you or your group look after and everyone reads, like fixtures, a menu or a band’s songs.'),
        h('p', {}, h('strong', {}, 'Not for:'), ' anything personal, or anything people save in your app, like scores or sign-ups. Everyone sees the same rows, and your app can’t change them.')),
      h('div', { class: 'online-warn' },
        h('p', {}, h('strong', {}, 'Anyone who uses your app can open this whole spreadsheet.'), ' That includes hidden columns and every other tab.'),
        h('p', {}, 'Never use the one your Google Form fills in. It holds every answer people gave.'),
        h('p', {}, 'If you stop sharing it later, people who have already opened your app may still have a copy of its rows.')),
      h('ol', { class: 'online-steps' },
        h('li', {}, 'In Google Sheets, make a new, separate spreadsheet.'),
        h('li', {}, 'Put headings in row 1, and only what everyone may see below. ', copyRows),
        h('li', {}, 'Choose ', h('strong', {}, 'Share'), ', then ', h('strong', {}, 'Anyone with the link'), ' and ', h('strong', {}, 'Viewer'), '. If other people help look after the list, add them there by email as ', h('strong', {}, 'Editor'), '.'),
        h('li', {}, h('label', { for: 'online-link' }, 'Copy the link and paste it here.'), link)),
      h('label', { class: 'online-sure' }, sure, h('span', {}, 'I’ve looked at every tab. Nothing in this spreadsheet is private.')),
      say, offer,
    ], [btn('Cancel', 'cancel', () => close()), go]);
    ready();
  };

  // ---------- 2 ----------
  const match = () => {
    const use = btn('Use these rows', 'use', () => { chosen = chosen.map((c) => ({ ...c, name: c.name.trim() })); form(); }, true);
    const again = btn('Check again', 'again', () => check(again, true));
    const bad = h('p', { class: 'online-problem', role: 'alert', 'data-ab': 'online-names' }), left = h('p', { class: 'muted', 'data-ab': 'online-unfilled' });
    const ready = () => {
      let why = '';
      chosen.forEach((c, i) => {
        const p = nameProblem(c.name.trim(), chosen.filter((x, j) => j < i).map((x) => x.name.trim()));
        inputs[i].setAttribute('aria-invalid', String(!!p));
        why ||= p && `${c.heading}: ${p}.`;
      });
      bad.textContent = why; use.disabled = !!why;
      const extra = unfilledFields(table, chosen.map((c) => ({ name: c.name.trim() }))).map((f) => f.name);
      left.textContent = extra.length ? `No column fills ${listed(extra)}, so ${extra.length === 1 ? 'it' : 'they'} will be blank.` : '';
    };
    const inputs = chosen.map((c) => h('input', { class: 'ctl', value: c.name, 'aria-label': `Name in your app for ${c.heading}`, 'data-ab': 'online-name:' + c.heading, oninput: (e) => { c.name = e.target.value; ready(); } }));
    const n = answer.rows.length, rows = (k) => `${k} row${k === 1 ? '' : 's'}`;
    const blank = answer.columns.filter((c) => c.blanks);
    show(2, 'Is this the right sheet?', [
      h('p', {}, n ? `It has ${rows(n)}${answer.more ? ' or more' : ''}. The names are what your events use.` : 'It has headings, but no rows yet.'),
      h('div', { class: 'online-match' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Heading in the sheet', 'Name in your app', 'Kind', 'First rows'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, chosen.map((c, i) => h('tr', {}, h('th', { scope: 'row' }, c.heading), h('td', {}, inputs[i]),
          h('td', {}, answer.columns[i].number
            ? h('select', { class: 'ctl', 'aria-label': `Kind for ${c.heading}`, 'data-ab': 'online-kind:' + c.heading, onchange: (e) => { c.type = e.target.value; } },
              h('option', { value: 'number', selected: c.type === 'number' }, 'Number'), h('option', { value: 'text', selected: c.type === 'text' }, 'Text'))
            : 'Text'),
          h('td', { class: 'online-first' }, answer.columns[i].first.join(', ') || '—')))))),
      bad, left,
      blank.length ? h('div', { class: 'online-warn', 'data-ab': 'online-blanks' },
        blank.map((c) => h('p', {}, h('strong', {}, c.heading), ` is blank in ${c.blanks} of ${rows(n)}.`)),
        h('p', {}, `If ${blank.length === 1 ? 'it isn’t' : 'they aren’t'} blank in your sheet, select the column there, choose Format, Number, Plain text, then check again.`)) : null,
      answer.more ? h('p', { class: 'online-warn', 'data-ab': 'online-more' }, `Only the first ${MAX_ROWS.toLocaleString('en')} rows are used.`) : null,
      say,
    ], [btn('Back', 'back', paste), again, use]);
    ready();
  };

  // ---------- 3 ----------
  let formLink = table.source?.form?.url || '', formLabel = table.source?.form?.label || `Suggest a ${oneOf(table.name)}`;
  const form = () => {
    const url = h('input', { class: 'ctl', type: 'url', id: 'online-form', value: formLink, autocomplete: 'off', 'data-ab': 'online-form', oninput: (e) => { formLink = e.target.value; say.textContent = ''; } });
    const label = h('input', { class: 'ctl', id: 'online-form-label', value: formLabel, 'data-ab': 'online-form-label', oninput: (e) => { formLabel = e.target.value; } });
    const finish = (f) => { onDone({ sheet, chosen, form: f, prototype }); close(); };
    show(3, `Let people send in new ${table.name.toLowerCase()}? (optional)`, [
      h('div', { class: 'online-field' }, h('label', { for: 'online-form' }, 'Link to the Google Form'), url),
      h('div', { class: 'online-field' }, h('label', { for: 'online-form-label' }, 'Words on the button'), label),
      prototype ? h('div', { class: 'online-warn', 'data-ab': 'online-form-note' },
        h('p', {}, h('strong', {}, 'Tell the people filling it in.'), ' Put this in your form’s description, before you share it:'),
        h('p', { class: 'online-quote' }, PROTOTYPE_NOTE),
        h('p', {}, 'Before you use anything real, make a separate spreadsheet and check the answers yourself.'))
        : h('p', {}, 'Answers land in the form’s own private spreadsheet. Read them, then copy the good ones into the sheet you shared.'),
      h('p', { class: 'muted' }, 'Try the form’s link in a private window first, to check it doesn’t ask people to sign in.'),
      say,
    ], [btn('Back', 'back', match), btn('No form', 'no-form', () => finish(null)), btn('Add the button', 'add-form', () => {
      const ok = readFormLink(formLink);
      if (!ok) { say.textContent = 'That isn’t a link people can fill in. Open the form, choose Send or Publish, copy the link, and paste that.'; url.focus(); return; }
      if (!formLabel.trim()) { say.textContent = 'Type the words for the button.'; label.focus(); return; }
      finish({ url: ok, label: formLabel.trim() });
    }, true)]);
  };

  const { dlg, close } = modal(`Rows for ${table.name}`, [head, body], foot);
  dlg.classList.add('online-dlg');
  dlg.addEventListener('close', () => { closed = true; });
  paste();
  link.focus();
  return { close };
}
