// The site's apps as text under it, in App Builder's own text, and changes read back onto the same apps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appsText, readApps, splitApps, writeApps } from '../src/core/apps-text.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { readProject } from '../src/core/tree.js';
import { appAi } from '../src/app-ai-bundle.js';

const read = (path) => JSON.parse(readFileSync(new URL('../plans/' + path, import.meta.url), 'utf8'));
const site = readProject(read('app-size-stage-5/learn-twinkle.site.json')), [app] = site.apps;
const piano = JSON.parse(Buffer.from(app.data.split(',')[1], 'base64').toString()), files = new Map([[app.slug, piano]]), texts = writeApps(files, appAi);
const whole = siteText(site) + appsText(texts), go = (text, s = site, f = files, t = texts) => { const { site: words, apps } = splitApps(text); return { words, ...readApps(s, apps, f, t, appAi) }; };

test('the site and its app in one text; nothing changed keeps the app’s file', () => {
  assert.match(whole, /\n# App Piano chord finder\n\n- event text: 3\n/);
  const r = go(whole); assert.deepEqual([r.errors, r.notes, r.changed], [[], [], []]); assert.deepEqual(r.apps, site.apps); assert.equal(r.words.trimEnd() + '\n', siteText(site));
  const inHtml = splitApps('# Site A\n# Page Home\n- Custom HTML:\n  # App not one\n'); assert.equal(inHtml.apps.length, 0);
});
test('a param renamed in the app and on the page, in one go', () => {
  const r = go(whole.replaceAll('showChord', 'playChord')); assert.deepEqual(r.errors, []); assert.deepEqual(r.changed, [app.slug]);
  assert.deepEqual(r.apps[0].messages.listens, ['playChord']); assert.equal(r.apps[0].slug, app.slug);
  const s = readSiteText(r.words, { base: { ...site, apps: r.apps } }); assert.deepEqual(s.errors, []); assert.equal(s.project.pages[0].events.flatMap((e) => e.actions).find((a) => a.type === 'send').message, 'playChord');
  assert.match(readSiteText(siteText(site), { base: { ...site, apps: r.apps } }).errors[0].message, /doesn’t get param showChord/, 'the page’s half forgotten');
  assert.ok(go(whole.replace(/param showChord \(/, 'param playChord (')).errors.length, 'the app’s own events forgotten');
});
test('a mistake in the app gives its line in the whole text', () => {
  const at = whole.split('\n').findIndex((l) => /^- .*: button/.test(l)), lines = whole.split('\n'); lines[at] = 'What is this?';
  assert.equal(go(lines.join('\n')).errors[0].line, at + 1);
});
test('uploads and sheets come back from the app; a missing file is named; a new app joins the site', () => {
  const old = { ...structuredClone(piano), assets: [{ name: 'cat', data: 'data:image/png;base64,AA==' }], sounds: [{ name: 'purr', data: 'data:audio/mpeg;base64,AA==' }], pages: [{ name: 'map', data: '<p>' }], variables: [...(piano.variables || []), { name: 'Songs', table: { fields: [{ name: 'title', type: 'text' }] }, value: [], source: { kind: 'google-sheet', id: 'made-up', columns: { title: 'Title' } } }] };
  const f = new Map([[app.slug, old]]), t = writeApps(f, appAi), text = siteText(site) + appsText(t);
  const r = go(text.replace('# App Piano chord finder', '# App Piano'), site, f, t), now = r.files.get(app.slug);
  assert.deepEqual([r.errors, r.notes], [[], []]); for (const k of ['assets', 'sounds', 'pages']) assert.deepEqual(now[k], old[k], k); assert.deepEqual(now.variables.at(-1).source, old.variables.at(-1).source); assert.equal(now.name, 'Piano');
  assert.match(go(text.replace('uploaded picture cat', 'uploaded picture dog'), site, f, t).notes[0].message, /isn’t in the site/);
  const more = go(whole + '\n# App Dice\n- event text: 3\n# Screen Home\n- Roll: button "Roll"\n'); assert.deepEqual(more.errors, []); assert.deepEqual(more.apps.map((a) => a.slug), [app.slug, 'dice']); assert.match(more.notes[0].message, /- App dice: Dice/);
});
