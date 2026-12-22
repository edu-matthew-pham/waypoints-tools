// "Choose sound" on a page typed by hand: listen to the student's own sounds and the ready-made ones, then put one in as a tag.
import { h, pickFile } from './dom.js';
import { componentsUsing, pagesUsingSound } from '../core/generate.js';
import { SOUNDS, SOUND_TYPES, soundEnding, soundFileName } from '../core/sounds.js';
import { available, keep, soundSrc } from '../media.js';
import { commit, page, state, undo } from '../state.js';
import { addSound } from './write.js';

const CAP = [5_000_000, 1_000_000]; // as App Builder: [with the browser's media store, without]
let win, chosen = null, player, playing = null;

export function openSounds() {
  if (!win) {
    player = new Audio(); player.preload = 'none';
    for (const e of ['ended', 'pause', 'error']) player.addEventListener(e, () => { if (e === 'error' && playing) draw('That sound couldn’t be played.'); playing = null; marks(); });
    win = h('dialog', { class: 'window choose', 'aria-labelledby': 'sounds-title', onclick: (e) => { if (e.target === win) win.close(); }, onclose: stop }); document.body.append(win);
  }
  chosen = null; draw(); win.showModal();
}
const stop = () => { playing = null; player.pause(); player.removeAttribute('src'); marks(); };
const marks = () => win.querySelectorAll('[data-play]').forEach((b) => { const on = b.dataset.play === playing; b.textContent = on ? '■' : '▶'; b.setAttribute('aria-label', `${on ? 'Stop' : 'Play'} ${b.dataset.play}`); });
function play(file) {
  if (playing === file) return stop();
  player.src = soundSrc(state.project, file); playing = file; marks();
  player.play().catch(() => { /* the error event says so */ });
}
const use = () => { if (!chosen) return; win.close(); addSound(`sounds/${chosen}`); };

function remove(s, i) {
  const on = pagesUsingSound(state.project, s.file), kept = componentsUsing(state.project, { sound: s.file });
  if (on.length) return draw(`${s.file} is used on ${on.map((p) => (p === page() ? 'this page' : p.name)).join(', ')}. Take it out of there first.`);
  if (kept.length) return draw(`${s.file} is part of ${kept.map((c) => `“${c.name}”`).join(' and ')}, saved in My components. Delete that component first, or keep the sound.`);
  if (playing === s.file) stop();
  commit(() => { state.project.sounds = state.project.sounds.filter((x) => x.file !== s.file); });
  if (chosen === s.file) chosen = null;
  draw('', h('p', { class: 'removed', role: 'status' }, `Removed ${s.file}.`, h('button', { type: 'button', 'data-do': 'put-back', onclick: () => { undo(); draw(); win.querySelector(`[data-remove="${s.file}"]`)?.focus(); } }, 'Put it back')));
  (win.querySelectorAll('[data-remove]')[i] || win.querySelector('[data-do=upload-sound]')).focus();
}

// How long it is, in seconds. A file this browser can't play is turned away here, not found out on the finished page
const lengthOf = (url) => new Promise((ok, no) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(a.duration); a.onerror = no; a.src = url; });
const readFile = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
const canOgg = () => { try { return !!new Audio().canPlayType('audio/ogg'); } catch { return false; } };
function upload() {
  const ogg = canOgg();
  const accept = ogg ? 'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg' : 'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,.mp3,.m4a,.wav';
  pickFile(accept, async (file) => {
    const end = soundEnding(file?.name);
    if (!end) return draw(ogg ? 'Choose a sound file: MP3, M4A, WAV or OGG.' : 'Choose a sound file: MP3, M4A or WAV.');
    if (end === 'ogg' && !ogg) return draw('This browser can’t play OGG files. Try an MP3, M4A or WAV.');
    const max = CAP[(await available()) ? 0 : 1];
    if (file.size > max) return draw(`That sound is too big. Keep it under ${Math.round(max / 1e6)} MB: a shorter one, or an MP3.`);
    let data; try { data = String(await readFile(file)).replace(/^data:[^,]*,/, `data:${SOUND_TYPES[end]};base64,`); await lengthOf(data); } catch { return draw('This browser can’t play that file. Try an MP3.'); }
    const kept = await keep(data), name = soundFileName(file.name, state.project.sounds);
    commit(() => { state.project.sounds = [...(state.project.sounds || []), { file: name, data: kept.data, type: SOUND_TYPES[end], size: kept.size }]; }, { message: win.open ? '' : `Added ${name}.` });
    if (!win.open) return;
    chosen = name; draw(); const at = win.querySelector('input:checked'); at.focus(); at.scrollIntoView({ block: 'nearest' });
  });
}
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : '');

function draw(problem = '', note = '') {
  const where = h('code', {}), go = h('button', { type: 'submit', class: 'main-button', 'data-do': 'use-sound' }, 'Use this sound'), own = state.project.sounds || [];
  const ready = () => { go.disabled = !chosen; where.textContent = chosen ? `sounds/${chosen}` : ''; };
  const row = (file, about, s, i) => {
    const small = h('small', {}, about);
    if (s) lengthOf(soundSrc(state.project, file)).then((n) => { small.textContent = clock(n); }, () => { small.textContent = 'Missing from this browser'; });
    return h('div', { class: 'sound-row' }, h('button', { type: 'button', 'data-play': file, onclick: () => play(file) }), h('label', {}, h('input', { type: 'radio', name: 'sound', value: file, checked: file === chosen, onchange: () => { chosen = file; ready(); } }), h('span', {}, file), small),
      s && h('button', { type: 'button', class: 'sound-remove', 'data-remove': file, title: `Remove ${file}`, 'aria-label': `Remove ${file}`, onclick: () => remove(s, i) }, '×'));
  };
  win.replaceChildren(h('form', { class: 'window-in', onsubmit: (e) => { e.preventDefault(); use(); }, ondblclick: (e) => { if (e.target.closest('.sound-row label')) use(); } },
    h('header', {}, h('h2', { id: 'sounds-title' }, 'Choose sound'), h('button', { type: 'button', 'data-do': 'upload-sound', onclick: upload }, '+ Upload sound')),
    h('p', { class: 'problem', role: 'alert' }, problem), note,
    h('div', { class: 'choices' }, h('h3', {}, 'Yours'), own.length ? own.map((s, i) => row(s.file, '', s, i)) : h('p', { class: 'hint' }, 'None yet. Upload one, or use a ready-made sound.'),
      h('h3', {}, 'Ready to use'), Object.entries(SOUNDS).map(([name, about]) => row(`${name}.mp3`, about))),
    h('footer', {}, where, h('button', { type: 'button', 'data-do': 'cancel-sound', onclick: () => win.close() }, 'Cancel'), go)));
  marks(); ready();
}
