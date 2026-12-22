// Sounds for a site: the ready-made ones, which are App Builder's (made for it, CC0), and the student's own uploads
// (project.sounds: [{ file, data, type, size }], kept like pictures). Both are exported as real files in sounds/.
import { uploadFileName } from './pictures.js';

export const SOUNDS = { chime: 'Short sound', pop: 'Short sound', win: 'Short sound', oops: 'Short sound', beat: 'Drum beat', calm: 'Music', upbeat: 'Music', sleepy: 'Music box' };
export const SOUND_TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg' };
export const SOUND_FILE_RE = /^[a-z0-9]+(-[a-z0-9]+)*\.(mp3|m4a|wav|ogg)$/;
export const SOUND_DATA_RE = /^(media:[0-9a-f]{8}|data:audio\/(mpeg|mp4|wav|ogg);base64,[A-Za-z0-9+/=]+)$/;
export const soundEnding = (file) => { const e = /\.([a-z0-9]+)$/i.exec(String(file ?? ''))?.[1].toLowerCase(); return Object.hasOwn(SOUND_TYPES, e ?? '') ? e : ''; };

// A clean name nothing else has: "Camp Song.MP3" -> "camp-song.mp3". The ready-made names are taken
export function soundFileName(rawName, own = []) {
  const end = soundEnding(rawName) || 'mp3', used = [...Object.keys(SOUNDS).map((s) => `${s}.mp3`), ...own.map((s) => s.file)].map((f) => f.replace(/\.[a-z0-9]+$/, '.png')); // (no two with one name and different endings)
  const named = /\.[^.]*$/.test(String(rawName)) ? String(rawName).replace(/\.[^.]*$/, '') : String(rawName);
  return uploadFileName(`${/[a-z0-9]/i.test(named) ? named : 'sound'}.png`, 'image/png', used).replace(/png$/, end);
}
// The file in sounds/ that an address in the code means, like camp-song.mp3, or undefined
export function soundNamed(src, own = []) {
  const file = /^(?:\.\/)*sounds\/(.+)$/.exec(String(src ?? '').trim())?.[1];
  return file && (Object.hasOwn(SOUNDS, file.replace(/\.mp3$/, '')) && file.endsWith('.mp3') || (own || []).some((s) => s?.file === file)) ? file : undefined;
}
export const readyMade = (file) => file.endsWith('.mp3') && Object.hasOwn(SOUNDS, file.slice(0, -4));
