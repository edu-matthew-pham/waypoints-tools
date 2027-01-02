// A backup carries the pictures and recordings its rows point to (src/backup-files.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { withFiles, takeFiles } from '../src/backup-files.js';
import { makeBackup, parseBackup } from '../src/core/export.js';

const A = 'media:0000000a', B = 'media:0000000b';
const project = { name: 'T', variables: [{ name: 'rows', value: [], remember: true, table: { fields: [{ name: 'photo' }] } }] };
const backup = (...photos) => makeBackup(project, new Map([['rows', photos.map((photo) => ({ photo }))]]), new Date(0));
const here = (files) => async (ref) => (files[ref] ? { blob: new Blob([files[ref]]), type: 'image/png' } : null);
const photosIn = (text) => parseBackup(text, project).data.rows.map((r) => r.photo);

test('each file goes in once, and one that isn’t here is counted', async () => {
  const { parts, missing } = await withFiles(backup(A, A + '#t=1,2', B), here({ [A]: 'one' })), raw = JSON.parse(parts.join(''));
  assert.deepEqual([missing, raw.files], [1, { [A]: 'data:image/png;base64,b25l' }]);
  assert.deepEqual(photosIn(parts.join('')), [A, A + '#t=1,2', B], 'an App Builder from before this reads it too');
  assert.deepEqual((await withFiles(backup('star'), here({}))).parts, [backup('star')], 'no files: the backup as it was');
});
test('the files come back, under another name where theirs is taken', async () => {
  const kept = [], keep = async (ref, blob) => { kept.push([ref, blob.type, await blob.text()]); return ref === A ? 'media:000000ff' : ref; };
  const text = (await withFiles(backup(A, A + '#t=1,2', B), here({ [A]: 'one', [B]: 'two' }))).parts.join(''), got = await takeFiles(text, { keep, read: here({}) });
  assert.deepEqual(kept, [[A, 'image/png', 'one'], [B, 'image/png', 'two']]);
  assert.deepEqual([photosIn(got.text), got.missing], [['media:000000ff', 'media:000000ff#t=1,2', B], 0]);
});
test('a backup from before, one with a web page in it, and one that isn’t a backup', async () => {
  const keep = async () => assert.fail('nothing to keep');
  assert.equal((await takeFiles(backup(A, B), { keep, read: here({ [A]: 'one' }) })).missing, 1);
  const page = JSON.stringify({ ...JSON.parse(backup(A)), files: { [A]: 'data:text/html;base64,AAAA' } });
  assert.equal((await takeFiles(page, { keep, read: here({}) })).missing, 1);
  for (const t of ['', 'not json', '[]', '{"data":1}']) assert.equal((await takeFiles(t, { keep })).text, t);
});
