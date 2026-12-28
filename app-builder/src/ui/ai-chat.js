// What a person sees when an app hands work to their own AI chat (core/ai-chat.js), and when it takes or saves many
// pictures at once. Used by player.js, so it's the same in App Builder and in an app's own page.
import { h } from './dom.js';
import { copyText } from './copy-text.js';
import { drawnTo, pictures } from './component-ui.js';
import { problemsForAi } from '../core/ai-chat.js';
import { picturesPdf } from '../core/pictures-file.js';
import { makeZip } from '../../../shared/zip.js';

const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const btn = (label, name, onclick, primary) => h('button', { class: 'btn' + (primary ? ' primary' : ''), type: 'button', 'data-ab': 'chat-' + name, onclick }, label);

// Copied, and what went with it. Where the browser won't copy, the words are shown to copy by hand
export async function sayCopied(player, { text, sent }) {
  if (await copyText(text)) {
    const rows = sent.filter((t) => t.count).map((t) => `${many(t.count, 'row')} from ${t.name}`);
    player.toast(`Prompt copied${rows.length ? `, with ${rows.join(' and ')}` : ''}. Paste it into your AI chat.`);
    return;
  }
  const box = h('textarea', { class: 'ctl', rows: 10, readonly: true, 'aria-label': 'The prompt' });
  box.value = text;
  const close = player.dialog(h('div', { class: 'ab-dlg wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Copy this prompt' },
    h('p', { class: 'ab-dlg-msg' }, 'This browser won’t copy it for you. Copy all of this, then paste it into your AI chat.'), box,
    h('div', { class: 'ab-dlg-btns' }, btn('Done', 'close', () => close(), true))));
  box.focus(); box.select();
}

// Paste an answer: says what it found as soon as it's pasted. Nothing goes in the table until Put in the table
// file: { text, name } when it came from a CSV file instead
export function chooseAnswer(player, { table, fields, file = null }) {
  const rt = player.rt, before = document.activeElement;
  const box = h('textarea', { class: 'ctl', rows: 6, spellcheck: 'false', id: 'chat-answer', 'data-ab': 'chat-answer', oninput: () => look() });
  if (file) box.value = file.text;
  const out = h('div', { class: 'chat-found', 'data-ab': 'chat-found', role: 'status' });
  const put = btn('Put in the table', 'put', () => { const got = rt === player.rt ? rt.putAnswer(box.value) : null; if (got?.problems.length) look(); else shut(); }, true);
  let close = () => {};
  const shut = () => { close(); if (before?.isConnected) before.focus?.({ preventScroll: true }); };
  function look() {
    if (rt !== player.rt) { shut(); return; }
    put.disabled = true;
    if (!box.value.trim()) { out.replaceChildren(); return; }
    const got = rt.readAnswer(box.value), { add, change, problems, notes } = got;
    if (problems.length) {
      const said = h('span', { class: 'muted' });
      out.replaceChildren(h('p', { class: 'chat-bad' }, problems.length === 1 ? 'There’s a problem, so nothing has gone in the table:' : `There are ${problems.length} problems, so nothing has gone in the table:`),
        h('ul', {}, problems.slice(0, 6).map((p) => h('li', {}, p)), problems.length > 6 ? h('li', {}, `and ${problems.length - 6} more`) : null),
        file ? h('p', { class: 'muted' }, `Its first line should be the column names. The table has ${fields.map((f) => f.name).join(', ')}.`) : h('div', { class: 'chat-fix' }, btn('Copy this for the AI', 'fix', async () => { said.textContent = (await copyText(problemsForAi(problems, got.fields.length ? got.fields : fields))) ? 'Copied. Paste it into the same chat.' : 'Couldn’t copy. Your browser may be blocking it.'; }), said));
      return;
    }
    const rows = [...change.map((c) => c.values), ...add], text = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
    const counts = [change.length ? `${many(change.length, 'row')} filled in` : '', add.length ? `${many(add.length, 'new row')}` : ''].filter(Boolean).join(' and ');
    out.replaceChildren(h('p', { class: 'chat-good' }, `Found ${counts}. Check a few before you put them in.`), ...notes.map((n) => h('p', { class: 'muted' }, n)),
      h('div', { class: 'chat-rows', tabindex: '0', role: 'group', 'aria-label': 'The rows it found' }, h('table', {}, h('thead', {}, h('tr', {}, got.fields.map((f) => h('th', { scope: 'col' }, f.name)))),
        h('tbody', {}, rows.slice(0, 50).map((r) => h('tr', {}, got.fields.map((f) => h('td', {}, text(r[f.name])))))))),
      ...(rows.length > 50 ? [h('p', { class: 'muted' }, `and ${rows.length - 50} more`)] : []));
    put.disabled = false;
  }
  put.disabled = true;
  close = player.dialog(h('div', { class: 'ab-dlg wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': file ? `Rows for ${table}` : `Paste an answer to ${table}`, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') shut(); } },
    ...(file ? [h('p', { class: 'ab-dlg-msg' }, h('strong', {}, file.name))] : [h('label', { class: 'ab-dlg-msg', for: 'chat-answer' }, 'Paste the AI’s whole answer here'), box]), out,
    h('div', { class: 'ab-dlg-btns' }, btn('Cancel', 'cancel', shut), put)));
  if (!file) { box.focus(); return; }
  look();
  (put.disabled ? put.previousSibling : put).focus();
}

// Many pictures from the device, in order of file name: scan2 before scan10. Kept bigger than a Photo's, so writing can be read
const SIDE = 1800, CAP = 25_000_000;
export function choosePictures(player) {
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true }), rt = player.rt;
  input.addEventListener('change', async () => {
    const files = [...input.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), kept = [];
    let missed = 0;
    for (const [i, file] of files.entries()) {
      if (rt !== player.rt) return; // the app was stopped or started again
      if (files.length > 3) player.toast(`Reading picture ${i + 1} of ${files.length}…`);
      if (!file.type.startsWith('image/') || file.size > CAP) { missed++; continue; }
      const url = URL.createObjectURL(file);
      try {
        const c = await drawnTo(url, SIDE), blob = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.82); });
        kept.push(player.keepMedia(blob));
      } catch { missed++; } finally { URL.revokeObjectURL(url); }
    }
    if (rt !== player.rt) return;
    rt.addPictures(kept);
    player.toast(`${kept.length ? `${many(kept.length, 'picture')} added.` : ''}${missed ? ` ${missed === 1 ? 'One file wasn’t a picture that can be read' : `${missed} files weren’t pictures that can be read`}, so ${missed === 1 ? 'it was' : 'they were'} left out. Save a PDF’s pages as pictures first.` : ''}`.trim());
  });
  input.click();
}

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
export async function savePictures(player, { filename, kind, files }) {
  const pages = [], out = [];
  let missed = 0;
  player.toast(`Getting ${many(files.length, 'picture')} ready…`);
  for (const f of files) {
    try {
      const src = pictures.lookup(f.src) || f.src;
      if (kind === 'pdf') {
        const c = await drawnTo(src, SIDE), blob = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.85); });
        pages.push({ name: f.name, jpeg: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height });
      } else {
        const blob = await (await fetch(src)).blob();
        out.push({ name: `${f.name}.${EXT[blob.type.split(';')[0]] || 'jpg'}`, bytes: new Uint8Array(await blob.arrayBuffer()) });
      }
    } catch { missed++; }
  }
  const n = pages.length + out.length;
  if (n) player.download({ filename, mime: kind === 'pdf' ? 'application/pdf' : 'application/zip', bytes: kind === 'pdf' ? picturesPdf(pages) : makeZip(out) });
  player.toast(`${n ? `Downloaded ${many(n, 'picture')}.` : ''}${missed ? ` ${many(missed, 'picture')} couldn’t be saved.` : ''}`.trim());
}
