import test from 'node:test';
import assert from 'node:assert/strict';
import { readSaved, saveName, saveText } from '../src/core/file.js';
import { exampleProject, newProject } from '../src/core/tree.js';
import { siteFiles } from '../src/core/generate.js';
import { makeZip } from '../../shared/zip.js';

const bytes = (s) => new TextEncoder().encode(s);

test('a saved file opens as the same site, look and all', () => {
  const p = exampleProject();
  p.look = { style: 'editorial', colours: 'nord', own: { background: '#fafafa', corners: 'round' } };
  p.pages[0].children[0].children[0].props.text = 'Café “quotes” <b> 🌿';
  assert.deepEqual(readSaved(bytes(saveText(p))), p);
  assert.deepEqual(readSaved(bytes('\ufeff' + saveText(p))), p); // some editors add a byte order mark
  assert.equal(saveName(p), 'bush-club.site.json'); assert.equal(saveName({ ...newProject(), name: '???' }), 'my-site.site.json');
});

test('a file that can’t be opened says why', () => {
  const p = exampleProject(), says = (b, re) => assert.throws(() => readSaved(b), re);
  says(makeZip(siteFiles(p).map((f) => ({ name: f.name, bytes: bytes(f.text) }))), /exported website.*\.site\.json/);
  says(bytes(siteFiles(p)[0].text), /finished web page/);
  says(bytes('{"name":"x","screens":[]}'), /App Builder app/);
  says(bytes(JSON.stringify({ ...p, version: 99 })), /newer Site Builder/);
  for (const t of ['', 'hello', '{"tool":', 'null', '[]', '{}', '{"tool":"site-builder"}']) says(bytes(t), /./);
});

test('written pages are saved as typed, and files from before there were any still open', () => {
  const p = newProject(); p.pages[0].html = '<h1>Hi</h1>\n\t<p>“x” &amp; <b>y';
  assert.deepEqual(readSaved(bytes(saveText(p))), p);
  const old = JSON.parse(saveText(exampleProject())); old.version = 1;
  assert.equal(readSaved(bytes(JSON.stringify(old))).pages[0].children.length, 3);
});
