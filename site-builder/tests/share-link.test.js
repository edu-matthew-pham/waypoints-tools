import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LENGTH, WARN_LENGTH, canShareByLink, decodeSite, encodeSite, shareUrls, stripShareIds } from '../src/core/share-link.js';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { createComponent } from '../src/core/components.js';
import { applyComponentLook } from '../src/core/component-looks.js';
import { add, exampleProject, newProject, packed, uid } from '../src/core/tree.js';
import { siteFiles } from '../src/core/generate.js';

const BASE = 'https://tools.learningwaypoints.com/site-builder/';

test('canShareByLink allows plain sites and rejects uploads, sounds and apps', () => {
  assert.equal(canShareByLink(null), false);
  assert.equal(canShareByLink(newProject()), true);
  assert.equal(canShareByLink(exampleProject()), true);

  const withUpload = newProject();
  withUpload.uploads = [{ file: 'cat.png', data: 'x' }];
  assert.equal(canShareByLink(withUpload), false);

  const withSound = newProject();
  withSound.sounds = [{ file: 'ding.mp3', data: 'x' }];
  assert.equal(canShareByLink(withSound), false);

  const withApp = newProject();
  withApp.apps = [{ slug: 'quiz', name: 'Quiz', device: 'phone', data: '{}' }];
  assert.equal(canShareByLink(withApp), false);
});

test('all built-in templates and Bush Club round-trip with identical HTML/CSS and fit well under WARN_LENGTH', async () => {
  const cases = [['Bush Club', exampleProject()], ...STARTERS.map((s) => [s.id, fromStarter(s.id)])];
  for (const [label, original] of cases) {
    if (original.apps.length) { await assert.rejects(encodeSite(original), /apps can’t go in a link/, label); continue; } // shared as a file, as any site with an app is
    const encoded = await encodeSite(original);
    assert.ok(encoded.startsWith('z.'), `${label} uses deflate-raw`);
    const { view, warn, tooLong } = shareUrls(BASE, encoded);
    assert.equal(warn, false, `${label} link (${view.length}) should be under ${WARN_LENGTH}`);
    assert.equal(tooLong, false, `${label} link (${view.length}) should be under ${MAX_LENGTH}`);

    const restored = await decodeSite(encoded);
    assert.equal(restored.name, original.name, `${label} name`);
    assert.deepEqual(siteFiles(restored), siteFiles(original), `${label} generated HTML/CSS matches`);
  }
});

test('typed HTML pages, Custom HTML blocks and My components round-trip cleanly', async () => {
  const p = newProject();
  p.name = 'Mixed site';
  const hero = add(p.pages[0], null, 'hero');
  const comp = createComponent(p, hero, 'Banner', uid);
  p.customCss = applyComponentLook(p, comp, 'surface', 'tinted');
  const custom = add(p.pages[0], null, 'html');
  custom.props.html = '<details><summary>More</summary><p>Hello</p></details>';
  p.pages.push({ id: uid(), name: 'Typed', file: 'typed.html', title: 'Typed', html: '<h1>Typed page</h1>\n<p>Words.</p>', children: [] });

  const stripped = stripShareIds(p);
  assert.equal(stripped.pages[0].id, undefined, 'page ids stripped');
  assert.equal(stripped.pages[0].children[0].id, undefined, 'node ids stripped');
  assert.equal(stripped.components[0].id, comp.id, 'component id preserved');

  const restored = await decodeSite(await encodeSite(p));
  assert.equal(restored.components.length, 1);
  assert.equal(restored.components[0].id, comp.id);
  assert.equal(restored.pages[0].children[0].props.component, comp.id);
  assert.equal(restored.pages[1].html, '<h1>Typed page</h1>\n<p>Words.</p>');
  assert.deepEqual(siteFiles(restored), siteFiles(p));
});

test('encodeSite rejects sites with uploads and decodeSite rejects bad or truncated links', async () => {
  const p = newProject();
  p.uploads = [{ file: 'pic.png', data: 'abc' }];
  await assert.rejects(() => encodeSite(p), /uploaded pictures/i);

  const good = await encodeSite(exampleProject());
  await assert.rejects(() => decodeSite(''), /isn’t a shared site/);
  await assert.rejects(() => decodeSite('x.abcd'), /isn’t a shared site/);
  await assert.rejects(() => decodeSite('z.!!!not-base64!!!'), /isn’t a shared site/);
  await assert.rejects(() => decodeSite(good.slice(0, Math.floor(good.length / 2))), /cut short|isn’t a shared site/);

  const appBuilderPayload = 'j.' + Buffer.from(JSON.stringify({ screens: [] })).toString('base64url');
  await assert.rejects(() => decodeSite(appBuilderPayload), /isn’t a shared site/);
});

test('shareUrls strips existing query/hash, formats classroom starter links, and flags length thresholds', () => {
  const small = shareUrls(BASE + '?lesson=code/site-builder/one#old', 'z.abc', { level: 2, lock: true });
  assert.equal(small.view, BASE + '#view=z.abc');
  assert.equal(small.open, BASE + '?level=2&lock=1#open=z.abc');
  assert.equal(small.warn, false);
  assert.equal(small.tooLong, false);

  const mid = shareUrls(BASE, 'z.' + 'a'.repeat(WARN_LENGTH));
  assert.equal(mid.warn, true);
  assert.equal(mid.tooLong, false);

  const big = shareUrls(BASE, 'z.' + 'a'.repeat(MAX_LENGTH));
  assert.equal(big.warn, false);
  assert.equal(big.tooLong, true);
});
