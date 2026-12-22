// "Choose image" on a page typed by hand: a window with the student's own pictures, the ready-made ones and Upload. The one
// they choose goes into their HTML as a tag, with the description left for them to write.
import { h } from './dom.js';
import { PICTURES, pictureFile, uploadFileName, uploadId } from '../core/pictures.js';
import { keep, pictureSrc } from '../media.js';
import { commit, state } from '../state.js';
import { pickPicture } from './upload.js';
import { addPicture } from './write.js';

let win, chosen = null;
export const choosePictureField = () => h('div', { class: 'for-pictures' }, h('h2', {}, 'Pictures'), h('button', { type: 'button', 'data-do': 'choose-image', onclick: open }, 'Choose image…'), h('p', { class: 'hint' }, 'Pick one of yours, or upload a new one.'));

function open() {
  if (!win) { win = h('dialog', { class: 'window choose', 'aria-labelledby': 'choose-title', onclick: (e) => { if (e.target === win) win.close(); } }); document.body.append(win); }
  chosen = null; draw(); win.showModal();
}
const use = () => { if (!chosen) return; win.close(); addPicture(pictureFile(chosen)); };

function draw(problem = '') {
  const tile = (id, name) => h('label', { title: name }, h('input', { type: 'radio', name: 'choose', value: id, checked: id === chosen, onchange: () => { chosen = id; ready(); } }), h('img', { src: pictureSrc(state.project, id), alt: '' }), h('span', { class: 'upload-name' }, name));
  const own = state.project.uploads || [], where = h('code', {}), go = h('button', { type: 'submit', class: 'main-button', 'data-do': 'use-picture' }, 'Use this picture');
  const ready = () => { go.disabled = !chosen; where.textContent = chosen ? pictureFile(chosen) : ''; };
  const upload = () => pickPicture(async ({ fileName, data }) => {
    const kept = await keep(data), file = uploadFileName(fileName, kept.type, state.project.uploads);
    commit(() => { state.project.uploads = [...(state.project.uploads || []), { file, data: kept.data, type: kept.type, size: kept.size }]; }, { message: win.open ? '' : `Added ${file}.` });
    if (!win.open) return;
    chosen = uploadId(file); draw(); win.querySelector('input:checked').focus();
  }, (text) => draw(text));
  win.replaceChildren(h('form', { class: 'window-in', onsubmit: (e) => { e.preventDefault(); use(); }, ondblclick: (e) => { if (e.target.closest('.pictures label')) use(); } },
    h('header', {}, h('h2', { id: 'choose-title' }, 'Choose image'), h('button', { type: 'button', 'data-do': 'upload-here', onclick: upload }, '+ Upload picture')),
    h('p', { class: 'problem', role: 'alert' }, problem),
    h('div', { class: 'choices' }, h('h3', {}, 'Yours'), own.length ? h('div', { class: 'pictures' }, own.map((u) => tile(uploadId(u.file), u.file))) : h('p', { class: 'hint' }, 'None yet. Upload one, or use a ready-made picture.'),
      h('h3', {}, 'Ready to use'), h('div', { class: 'pictures' }, Object.keys(PICTURES).map((id) => tile(id, `${id}.svg`)))),
    h('footer', {}, where, h('button', { type: 'button', 'data-do': 'cancel-choose', onclick: () => win.close() }, 'Cancel'), go)));
  ready();
}
