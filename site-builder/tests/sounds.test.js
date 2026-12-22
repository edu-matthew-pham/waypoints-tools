import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SOUNDS, soundFileName, soundNamed } from '../src/core/sounds.js';
import { blockChecks } from '../src/core/contain.js';
import { checkHtml } from '../src/core/check.js';
import { followLink } from '../src/core/pages.js';
import { componentsUsing, pagesUsingSound, usedSounds } from '../src/core/generate.js';
import { putSound } from '../src/core/put-picture.js';
import { newProject, packed, readProject } from '../src/core/tree.js';
import { buildSave, readSiteFile } from '../src/site-file.js';
import { bytesToDataUrl } from '../../shared/media.js';

const own = [{ file: 'camp-song.mp3', data: 'media:0011aabb', type: 'audio/mpeg', size: 4 }];

test('names: clean, and never one that’s taken', () => {
  assert.equal(soundFileName('Camp Song.MP3'), 'camp-song.mp3'); assert.equal(soundFileName('Camp Song.mp3', own), 'camp-song-2.mp3'); assert.equal(soundFileName('camp song.wav', own), 'camp-song-2.wav');
  assert.equal(soundFileName('calm.mp3'), 'calm-2.mp3'); assert.equal(soundFileName('歌.m4a'), 'sound.m4a'); assert.equal(soundFileName('a.b.ogg'), 'a-b.ogg');
  assert.equal(soundNamed('./sounds/calm.mp3'), 'calm.mp3'); assert.equal(soundNamed('sounds/calm.wav'), undefined); assert.equal(soundNamed('sounds/camp-song.mp3', own), 'camp-song.mp3'); assert.equal(soundNamed('sounds/constructor.mp3'), undefined);
  for (const s of Object.keys(SOUNDS)) assert.ok(existsSync(new URL(`../../app-builder/sounds/${s}.mp3`, import.meta.url)), s); // they're App Builder's files
});
test('a sound goes in as a whole tag, or changes the address of one that’s there', () => {
  const T = '<audio controls src="sounds/calm.mp3"></audio>', put = (s) => { const at = s.indexOf('|'), r = putSound(s.replace('|', ''), at, 'sounds/calm.mp3'); return r.html.slice(0, r.from) + '|' + r.html.slice(r.from); };
  assert.equal(put('<h1>a</h1>|'), `<h1>a</h1>\n${T}|`); assert.equal(put('<p>a</|p>\n<p>b</p>'), `<p>a</p>\n${T}|\n<p>b</p>`);
  assert.equal(put('<audio controls src="|sounds/pop.mp3"></audio>'), `${T.replace('</audio>', '')}|</audio>`); assert.equal(put('<audio contr|ols></audio>'), '<audio src="sounds/calm.mp3" controls>|</audio>');
  for (const s of ['<audio|', '<audio src="|', '<audio controls src=|']) assert.equal(put(`${s}\n<p class="x">b</p>`), `${T}|\n<p class="x">b</p>`, s);
});
test('mistakes with sounds', () => {
  const says = (html) => checkHtml(html, undefined, [], own).map((f) => f.text).join(' / ');
  for (const ok of ['<audio controls src="sounds/calm.mp3"></audio>', '<audio controls src="./sounds/camp-song.mp3"></audio>', '<audio controls>\n<source src="sounds/calm.mp3">\n</audio>', '<audio src="sounds/calm.mp3" controls>Sorry, no sound here.</audio>']) assert.equal(says(ok), '', ok);
  assert.match(says('<audio src="sounds/calm.mp3"></audio>'), /^Add controls/); assert.match(says('<audio controls></audio>'), /needs a src/); assert.match(says('<audio controls src="sounds/clam.mp3"></audio>'), /Did you mean sounds\/calm\.mp3\?/);
  assert.match(says('<audio controls src="camp song.mp3"></audio>'), /Did you mean sounds\/camp-song\.mp3\?/); assert.match(says('<audio controls src="sounds/zebra.mp3"></audio>'), /Yours: sounds\/camp-song\.mp3\. You can also use chime, /);
  assert.match(says('<audio controls><source src="sounds/zebra.mp3"></audio>'), /no sound called/); assert.match(says('<audio controls src="C:\\a.mp3"></audio>'), /own computer/); assert.match(says('<audio controls scr="sounds/calm.mp3"></audio>'), /src/); assert.match(says('<audio controls src="sounds/calm.mp3">'), /never closed/);
  assert.deepEqual(blockChecks('<audio controls src="sounds/camp-song.mp3"></audio>', [], own), []);
});
test('which sounds a site uses, for export and before removing one', () => {
  const p = newProject(), [home] = p.pages; p.sounds = [...own, { ...own[0], file: 'b.wav' }, { ...own[0], file: 'c.ogg' }, { ...own[0], file: 'd.mp3' }];
  home.html = '<audio controls src="sounds/camp-song.mp3"></audio><audio controls><source src="sounds/pop.mp3"></audio><!-- <audio src="sounds/d.mp3"></audio> -->';
  p.pages.push({ id: 'two', name: 'Two', file: 'two.html', title: 'Two', children: [{ id: 'x', type: 'paragraph', props: { text: '[Listen](sounds/b.wav)' }, children: [] }, { id: 'y', type: 'html', props: { html: '<audio controls src="sounds/calm.mp3"></audio>' }, children: [] }] });
  p.components = [{ id: 'k', name: 'Player', template: { type: 'html', props: { html: '<audio controls src="sounds/c.ogg"></audio>' } } }];
  const used = usedSounds(p); assert.deepEqual(used.own.map((s) => s.file), ['camp-song.mp3', 'b.wav']); assert.deepEqual(used.ready, ['pop.mp3', 'calm.mp3']);
  assert.deepEqual(pagesUsingSound(p, 'b.wav').map((x) => x.name), ['Two']); assert.deepEqual(componentsUsing(p, { sound: 'c.ogg' }).map((c) => c.name), ['Player']);
  assert.deepEqual(followLink(p, home, 'sounds/b.wav'), { file: 'sounds/b.wav' });
});
test('sounds are saved with the site and come back', async () => {
  const p = newProject(), bytes = new Uint8Array([73, 68, 51, 4]); p.sounds = [...own, { file: 'b.wav', data: bytesToDataUrl(bytes, 'audio/wav'), type: 'audio/wav', size: 4 }];
  const save = await buildSave(p, { getBytes: async () => ({ bytes, type: 'audio/mpeg' }) }); assert.equal(save.zip, true); assert.equal(save.missing, 0);
  const put = []; const back = await readSiteFile(save.data, { hasStore: async () => true, putMedia: async (ref, blob) => { put.push([ref, blob.type]); return ref; } });
  assert.deepEqual(back.project.sounds, p.sounds); assert.deepEqual(put, [['media:0011aabb', 'audio/mpeg']]); assert.equal(back.missing, 0);
  const none = await readSiteFile(save.data, { hasStore: async () => false }); assert.equal(none.project.sounds[0].data, bytesToDataUrl(bytes, 'audio/mpeg'));
  assert.deepEqual(readProject({ ...packed(p), sounds: [{ file: '../x.mp3', data: 'media:0011aabb' }, { file: 'x.mp3', data: 'javascript:1' }, null, own[0], own[0]] }).sounds, own); assert.deepEqual(readProject({ ...packed(newProject()), version: 9 }).sounds, []);
});
