import test from 'node:test';
import assert from 'node:assert/strict';
import { isUpload, pictureFile, pictureNamed, uploadFile, uploadFileName, uploadId } from '../src/core/pictures.js';
import { add, newProject, packed, readProject } from '../src/core/tree.js';
import { linesToText, pageHtml, pagesUsingUpload, siteFiles, usedUploads } from '../src/core/generate.js';
import { saveName, savesAsZip } from '../src/core/file.js';
import { buildSave, readSiteFile } from '../src/site-file.js';
import { makeZip, readZip } from '../../shared/zip.js';
import { bytesToDataUrl, collectRefs, dataUrlToBytes } from '../../shared/media.js';

const PNG_BYTES = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
const PNG_DATA = bytesToDataUrl(PNG_BYTES, 'image/png');

test('upload filenames are clean, safe, and unique', () => {
  assert.equal(uploadFileName('My Cat!.JPG', 'image/jpeg', []), 'my-cat.jpg');
  assert.equal(uploadFileName('My Cat!.JPG', 'image/jpeg', [{ file: 'my-cat.jpg' }]), 'my-cat-2.jpg');
  assert.equal(uploadFileName('???', 'image/png', []), 'picture.png');
  assert.equal(uploadFileName('photo.jpeg', '', []), 'photo.jpg');
  assert.equal(pictureFile(uploadId('my-cat.jpg')), 'images/my-cat.jpg');
  assert.equal(isUpload(uploadId('my-cat.jpg')), true);
  assert.equal(uploadFile(uploadId('my-cat.jpg')), 'my-cat.jpg');
});

test('uploaded pictures appear in HTML, typed pages, usedUploads, and pagesUsingUpload', () => {
  const p = newProject();
  p.uploads.push({ file: 'cat.jpg', data: 'media:a1b2c3d4', type: 'image/jpeg', size: 1234 });
  p.uploads.push({ file: 'unused.png', data: 'media:deadbeef', type: 'image/png', size: 500 });
  const img = add(p.pages[0], null, 'image');
  img.props.picture = uploadId('cat.jpg');
  img.props.alt = 'A ginger cat';

  const html = linesToText(pageHtml(p.pages[0], p).lines);
  assert.match(html, /<img src="images\/cat\.jpg" alt="A ginger cat">/);
  assert.deepEqual(usedUploads(p).map((u) => u.file), ['cat.jpg']);
  assert.deepEqual(pagesUsingUpload(p, 'cat.jpg').map((pg) => pg.name), ['Home']);
  assert.deepEqual(pagesUsingUpload(p, 'unused.png'), []);
  // siteFiles stays text-only (no crash on uploaded picture ids)
  assert.ok(!siteFiles(p).some((f) => f.name.includes('cat.jpg')));

  // Typed page referencing an uploaded picture
  p.pages.push({ id: 'p2', name: 'Gallery', file: 'gallery.html', title: 'Gallery', html: '<img src="./images/unused.png" alt="Test">', children: [] });
  assert.equal(pictureNamed('./images/unused.png', p.uploads), 'upload:unused.png');
  assert.deepEqual(usedUploads(p).map((u) => u.file), ['cat.jpg', 'unused.png']);
  assert.deepEqual(pagesUsingUpload(p, 'unused.png').map((pg) => pg.name), ['Gallery']);
});

test('readProject validates uploads and drops unsafe entries', () => {
  const p = newProject();
  p.uploads.push({ file: 'cat.png', data: 'media:12345678', type: 'image/png', size: 12 });
  const img = add(p.pages[0], null, 'image');
  img.props.picture = uploadId('cat.png');
  const raw = packed(p);
  raw.uploads.push(
    { file: '../evil.png', data: 'media:11111111', type: 'image/png' },
    { file: 'bad.svg', data: 'data:image/svg+xml;base64,PHN2Zz4=', type: 'image/svg+xml' },
    { file: 'badref.png', data: 'javascript:alert(1)', type: 'image/png' },
  );
  const back = readProject(raw);
  assert.deepEqual(back.uploads.map((u) => u.file), ['cat.png']);
  assert.equal(back.pages[0].children[0].props.picture, 'upload:cat.png');

  // Removing upload makes dangling image fall back to built-in default
  raw.uploads = [];
  const fallback = readProject(raw);
  assert.equal(fallback.pages[0].children[0].props.picture, 'river');
});

test('sites with uploads save as .site.zip and open back cleanly', async () => {
  const p = newProject();
  p.name = 'Photo Club';
  assert.equal(savesAsZip(p), false);
  assert.equal(saveName(p), 'photo-club.site.json');

  p.uploads.push({ file: 'club.png', data: 'media:abcdef12', type: 'image/png', size: PNG_BYTES.length });
  const img = add(p.pages[0], null, 'image');
  img.props.picture = uploadId('club.png');
  img.props.alt = 'Club banner';

  assert.equal(savesAsZip(p), true);
  assert.equal(saveName(p), 'photo-club.site.zip');

  const store = new Map([['media:abcdef12', { bytes: PNG_BYTES, type: 'image/png' }]]);
  const saved = await buildSave(p, { getBytes: async (u) => store.get(u.data) || null });
  assert.equal(saved.zip, true);
  assert.equal(saved.missing, 0);
  assert.equal(saved.filename, 'photo-club.site.zip');

  const entries = await readZip(saved.data);
  assert.ok(entries.has('site.json'));
  assert.deepEqual(entries.get('media/abcdef12.png'), PNG_BYTES);

  // Reopen with a simulated IndexedDB store
  const restored = new Map();
  const opened = await readSiteFile(saved.data, {
    hasStore: async () => true,
    putMedia: async (ref, blob) => {
      restored.set(ref, new Uint8Array(await blob.arrayBuffer()));
      return ref;
    },
  });
  assert.equal(opened.zip, true);
  assert.equal(opened.missing, 0);
  assert.equal(opened.project.uploads[0].file, 'club.png');
  assert.equal(opened.project.uploads[0].data, 'media:abcdef12');
  assert.deepEqual(restored.get('media:abcdef12'), PNG_BYTES);

  // Reopen without IndexedDB -> falls back to data: URL
  const noDb = await readSiteFile(saved.data, { hasStore: async () => false });
  assert.equal(noDb.missing, 0);
  assert.equal(noDb.project.uploads[0].data, PNG_DATA);
  assert.deepEqual(dataUrlToBytes(noDb.project.uploads[0].data).bytes, PNG_BYTES);
  assert.equal(collectRefs(noDb.project).size, 0);
});

test('readSiteFile rejects exported website zips and App Builder zips with clear messages', async () => {
  const exported = makeZip([{ name: 'index.html', bytes: new TextEncoder().encode('<!DOCTYPE html>') }]);
  await assert.rejects(() => readSiteFile(exported), /exported website/);
  const appZip = makeZip([{ name: 'project.json', bytes: new TextEncoder().encode('{"screens":[]}') }]);
  await assert.rejects(() => readSiteFile(appZip), /App Builder/);
});

test('a picture that’s only linked to is in the exported site, and counts as used', () => {
  const p = newProject(), [home] = p.pages; p.uploads = ['a', 'b', 'c', 'd'].map((n) => ({ file: `${n}.jpg`, data: 'media:00', type: 'image/jpeg' }));
  home.html = '<a href="images/a.jpg">Big</a> <a href="./images/river.svg">River</a> <!-- <a href="images/d.jpg">no</a> -->';
  p.pages.push({ id: 'two', name: 'Two', file: 'two.html', title: 'Two', children: [{ id: 'x', type: 'paragraph', props: { text: 'See [it](images/b.jpg)' }, children: [] }, { id: 'y', type: 'html', props: { html: '<a href="images/c.jpg">c</a>' }, children: [] }] });
  assert.deepEqual(usedUploads(p).map((u) => u.file), ['a.jpg', 'b.jpg', 'c.jpg']); assert.ok(siteFiles(p).some((f) => f.name === 'images/river.svg'));
  assert.deepEqual(['a', 'b', 'c', 'd'].map((n) => pagesUsingUpload(p, `${n}.jpg`).map((x) => x.name).join()), ['Home', 'Two', 'Two', '']);
});
