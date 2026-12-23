// "Choose image" on a page typed by hand: a window with the student's own pictures, the ready-made ones and Upload. The one
// they choose goes into their HTML as a tag, with the description left for them to write.
import { h } from './dom.js';
import { componentsUsing, pagesUsingUpload } from '../core/generate.js';
import { PICTURES, pictureFile, uploadFileName, uploadId } from '../core/pictures.js';
import { keep, pictureSrc } from '../media.js';
import { commit, page, state, undo } from '../state.js';
import { openSounds } from './choose-sound.js';
import { pickPicture } from './upload.js';
import { findOnlineFold, pasteWebPanel } from './web-picture-ui.js';
import { addPicture } from './write.js';

let win, chosen = null;
export const choosePictureField = () => h('div', { class: 'for-pictures' }, h('h2', {}, 'Pictures and sounds'), h('div', { class: 'two' }, h('button', { type: 'button', 'data-do': 'choose-image', onclick: openChoose }, 'Choose image…'), h('button', { type: 'button', 'data-do': 'choose-sound', onclick: openSounds }, 'Choose sound…')), h('p', { class: 'hint' }, 'Pick one of yours, or upload a new one.'));

export function openChoose() {
  if (!win) { win = h('dialog', { class: 'window choose', 'aria-labelledby': 'choose-title', onclick: (e) => { if (e.target === win) win.close(); } }); document.body.append(win); }
  chosen = null; draw(); win.showModal();
}
const use = () => { if (!chosen) return; win.close(); addPicture(pictureFile(chosen)); };

// Their own picture can go, unless something would lose it
function remove(u, i) {
  const on = pagesUsingUpload(state.project, u.file), kept = componentsUsing(state.project, { picture: uploadId(u.file) });
  if (on.length) return draw(`${u.file} is used on ${on.map((p) => (p === page() ? 'this page' : p.name)).join(', ')}. Take it out of there first.`);
  if (kept.length) return draw(`${u.file} is part of ${kept.map((c) => `“${c.name}”`).join(' and ')}, saved in My components. Delete that component first, or keep the picture.`);
  commit(() => { state.project.uploads = state.project.uploads.filter((x) => x.file !== u.file); });
  if (chosen === uploadId(u.file)) chosen = null;
  draw('', h('p', { class: 'removed', role: 'status' }, `Removed ${u.file}.`, h('button', { type: 'button', 'data-do': 'put-back', onclick: () => { undo(); draw(); win.querySelector(`[data-remove="${u.file}"]`)?.focus(); } }, 'Put it back')));
  (win.querySelectorAll('[data-remove]')[i] || win.querySelector('[data-do=upload-here]')).focus();
}

function draw(problem = '', note = '') {
  const tile = (id, name) => h('label', { title: name }, h('input', { type: 'radio', name: 'choose', value: id, checked: id === chosen, onchange: () => { chosen = id; ready(); } }), h('img', { src: pictureSrc(state.project, id), alt: '' }), h('span', { class: 'upload-name' }, name));
  const own = state.project.uploads || [], where = h('code', {}), go = h('button', { type: 'submit', class: 'main-button', 'data-do': 'use-picture' }, 'Use this picture');
  const ready = () => { go.disabled = !chosen; where.textContent = chosen ? pictureFile(chosen) : ''; };
  const upload = () => pickPicture(async ({ fileName, data }) => {
    const kept = await keep(data), file = uploadFileName(fileName, kept.type, state.project.uploads);
    commit(() => { state.project.uploads = [...(state.project.uploads || []), { file, data: kept.data, type: kept.type, size: kept.size }]; }, { message: win.open ? '' : `Added ${file}.` });
    if (!win.open) return;
    chosen = uploadId(file); draw(); win.querySelector('input:checked').focus();
  }, (text) => draw(text));
  const webOn = state.webPictures !== 'off';
  const pasteBox = webOn ? pasteWebPanel({
    mode: state.webPictures,
    buttonLabel: 'Use this web picture',
    onUse: ({ url, alt, credit }) => { win.close(); addPicture(url, { alt, credit }); },
  }) : '';
  win.replaceChildren(h('form', { class: 'window-in', onsubmit: (e) => { e.preventDefault(); use(); }, ondblclick: (e) => { if (e.target.closest('.pictures label')) use(); } },
    h('header', {}, h('h2', { id: 'choose-title' }, 'Choose image'), h('button', { type: 'button', 'data-do': 'upload-here', onclick: upload }, '+ Upload picture')),
    h('p', { class: 'problem', role: 'alert' }, problem), note,
    h('div', { class: 'choices' },
      webOn ? findOnlineFold() : '',
      h('h3', {}, 'Yours'), own.length ? h('div', { class: 'pictures' }, own.map((u, i) => h('div', { class: 'upload-tile' }, tile(uploadId(u.file), u.file), h('button', { type: 'button', class: 'upload-remove', 'data-remove': u.file, title: `Remove ${u.file}`, 'aria-label': `Remove ${u.file}`, onclick: () => remove(u, i) }, '×')))) : h('p', { class: 'hint' }, 'None yet. Upload one, or use a ready-made picture.'),
      h('h3', {}, 'Ready to use'), h('div', { class: 'pictures' }, Object.keys(PICTURES).map((id) => tile(id, `${id}.svg`))),
      pasteBox),
    h('footer', {}, where, h('button', { type: 'button', 'data-do': 'cancel-choose', onclick: () => win.close() }, 'Cancel'), go)));
  ready();
}
