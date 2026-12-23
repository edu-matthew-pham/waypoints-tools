// Share by link dialog: gives a #view= link (and an optional classroom starter #open= link), or nudges to
// Export website / Save the file when the site has uploads or is over MAX_LENGTH.
import { h } from './dom.js';
import { usedWebPictures } from '../core/generate.js';
import { setChoices } from '../core/levels.js';
import { canShareByLink, encodeSite, shareUrls } from '../core/share-link.js';
import { state } from '../state.js';

let win;

async function copyText(text, box, button, done) {
  const was = button.dataset.words ||= button.textContent;
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const tmp = h('textarea', { class: 'off-screen' });
    tmp.value = text;
    box.append(tmp);
    tmp.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    tmp.remove();
    button.focus();
  }
  button.textContent = ok ? done : 'Press Ctrl + C';
  clearTimeout(button.timer);
  button.timer = setTimeout(() => { button.textContent = was; }, 2500);
}

export async function openShare({ onExport, onSave }) {
  if (!win) {
    win = h('dialog', { class: 'window share', 'aria-labelledby': 'share-title', onclick: (e) => { if (e.target === win) win.close(); } });
    document.body.append(win);
  }

  const head = (title) => h('header', {},
    h('h2', { id: 'share-title' }, title),
    h('button', { type: 'button', 'data-do': 'share-close', onclick: () => win.close() }, 'Close'));

  const fileFallback = (reason) => {
    const body = h('div', { class: 'window-in' },
      head('Share'),
      h('p', {}, reason),
      h('ul', { class: 'share-list' },
        h('li', {}, 'To let someone view it: ', h('strong', {}, 'Export website'), ' (.zip).'),
        h('li', {}, 'To let someone edit a copy: ', h('strong', {}, 'Save the file'), ', and they can open it with ', h('strong', {}, 'File → Open'), ' in Site Builder.')),
      h('div', { class: 'ai-foot' },
        h('button', { type: 'button', onclick: () => win.close() }, 'Close'),
        h('span', { class: 'gap' }),
        h('button', { type: 'button', 'data-do': 'share-export', onclick: () => { win.close(); onExport(); } }, 'Export website'),
        h('button', { type: 'button', class: 'main-button', 'data-do': 'share-save', onclick: () => { win.close(); onSave(); } }, 'Save the file')));
    win.replaceChildren(body);
    win.showModal();
  };

  if (!canShareByLink(state.project)) {
    return fileFallback('This site has uploaded pictures, sounds or apps, so it can’t fit in a link.');
  }

  let encoded;
  try { encoded = await encodeSite(state.project); }
  catch (e) { return fileFallback(e?.message || 'This site couldn’t be turned into a link.'); }

  const { view, warn, tooLong } = shareUrls(location.href, encoded);
  if (tooLong) {
    return fileFallback('This site is too large for a link.');
  }

  const viewBox = h('input', { type: 'text', class: 'share-url', readonly: true, value: view, 'aria-label': 'Link to view your site', 'data-do': 'share-url', onfocus: (e) => e.target.select() });
  const copyBtn = h('button', { type: 'button', class: 'main-button', 'data-do': 'share-copy', onclick: () => copyText(view, win, copyBtn, 'Copied') }, 'Copy link');

  // Classroom starter / editable copy fold (#open= with optional ?level=, &lock=1 and &web-pictures=)
  const levelSel = h('select', { 'data-do': 'share-level', 'aria-label': 'Parts shown' },
    h('option', { value: '' }, 'Everything (unlocked)'),
    ...setChoices().map((c) => h('option', { value: String(c.set) }, `${c.set}: ${c.name}`)));
  const webSel = h('select', { 'data-do': 'share-web-pictures', 'aria-label': 'Web pictures' },
    h('option', { value: '' }, 'Default (Any link)'),
    h('option', { value: 'off' }, 'Off'),
    h('option', { value: 'approved' }, 'Approved sites'),
    h('option', { value: 'any' }, 'Any link'));
  const lockBox = h('input', { type: 'checkbox', 'data-do': 'share-lock' });
  const openUrlOf = () => shareUrls(location.href, encoded, { level: levelSel.value, lock: lockBox.checked, webPictures: webSel.value }).open;
  const openBox = h('input', { type: 'text', class: 'share-url', readonly: true, value: openUrlOf(), 'aria-label': 'Editable copy link', 'data-do': 'share-open-url', onfocus: (e) => e.target.select() });
  const updateOpen = () => { openBox.value = openUrlOf(); };
  levelSel.addEventListener('change', updateOpen);
  webSel.addEventListener('change', updateOpen);
  lockBox.addEventListener('change', updateOpen);
  const copyOpenBtn = h('button', { type: 'button', 'data-do': 'share-copy-open', onclick: () => copyText(openBox.value, win, copyOpenBtn, 'Copied') }, 'Copy editable link');

  const starterFold = h('details', { class: 'share-fold', 'data-sb': 'share-starter' },
    h('summary', {}, 'Editable copy / classroom starter link'),
    h('p', { class: 'hint' }, 'Opens directly in Site Builder as the viewer’s own copy. Optionally choose which parts or web pictures are allowed, or lock the toolbar for a class starter.'),
    h('div', { class: 'share-starter-row' },
      h('label', {}, 'Parts: ', levelSel),
      h('label', {}, 'Web pictures: ', webSel),
      h('label', { class: 'share-check' }, lockBox, ' Lock parts & templates')),
    openBox,
    h('div', { class: 'share-actions' }, copyOpenBtn));

  const hasWeb = usedWebPictures(state.project).length > 0;
  const body = h('div', { class: 'window-in' },
    head('Share by link'),
    h('p', {}, 'Anyone with this link can view your site, and open their own copy in Site Builder. Your site stays as it is; if you change it later, share a new link.'),
    viewBox,
    warn ? h('p', { class: 'hint', 'data-sb': 'share-warn' }, `A long link (${Math.round(view.length / 1000)}k characters). Email or a class page is safest; some chat apps cut long links short.`) : '',
    hasWeb ? h('p', { class: 'hint', 'data-sb': 'share-web-note' }, 'This site has pictures from the web. People who open the link will be asked before those pictures load.') : '',
    h('p', { class: 'hint' }, 'Nothing is uploaded: the site is inside the link.'),
    starterFold,
    h('div', { class: 'ai-foot' },
      h('button', { type: 'button', onclick: () => win.close() }, 'Close'),
      h('span', { class: 'gap' }),
      h('a', { class: 'btn-link', href: view, target: '_blank', rel: 'noopener', 'data-do': 'share-try' }, 'Try the link'),
      copyBtn));

  win.replaceChildren(body);
  win.showModal();
  viewBox.focus();
  viewBox.select();
}
