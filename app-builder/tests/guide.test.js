// The guide, "Blocks and event text" (guide/index.html, built by tools/build.mjs from guide-src/): every block has a
// home in its words, every section an app, Try it links open the App Builder beside it, and the committed page is up
// to date with the catalog (so it can't show something App Builder doesn't do).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { guideData } from '../guide-src/data.mjs';
import { guidePage, guideProblems } from '../guide-src/render.mjs';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';

const words = load(readFileSync(new URL('../guide-src/guide.yml', import.meta.url), 'utf8'));
const data = await guideData();
const html = guidePage(data, words);

test('every block is in exactly one section, and every section has an app', () => {
  assert.deepEqual(guideProblems(data, words), []);
  for (const type of [...Object.keys(CONDITIONS), ...Object.keys(ACTIONS), 'else', 'elseIf', 'subEvent', 'afterEvent', 'always'])
    assert.match(html, new RegExp(`id="${type}"`), `${type} has an entry`);
});

test('Try it opens the App Builder beside the guide, and nothing points at the tutorials site', () => {
  const links = [...html.matchAll(/class="wpt-et-try" href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length > 70, `${links.length} Try it links`);
  for (const l of links) assert.match(l, /^\.\.\/#open=z\./);
  assert.doesNotMatch(html, /tutorials\.learningwaypoints|wpt-t-only/);
  for (const s of data.sections) assert.match(html, new RegExp(`src="${s.picture}"`));
});

test('guide/index.html is up to date (npm run build)', () => {
  assert.equal(readFileSync(new URL('../guide/index.html', import.meta.url), 'utf8'), html);
});
