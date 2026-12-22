import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { appFrameHtml, appPath, appSlug, extractAppProjectFromHtml, parseAppJson } from '../src/core/apps.js';
import { add, newProject, packed, readProject } from '../src/core/tree.js';
import { cssInUse, linesToText, pageHtml, pagesUsingApp, siteCss, usedApps } from '../src/core/generate.js';
import { savesAsZip } from '../src/core/file.js';
import { buildSave, readSiteFile } from '../src/site-file.js';

const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });

const SAMPLE_APP = {
  version: 2,
  name: 'Tap Counter',
  device: 'phone',
  screens: [{ id: 's1', name: 'Home', objects: [], events: [] }],
};

test('appSlug, parseAppJson, and extractAppProjectFromHtml work cleanly', () => {
  assert.equal(appSlug('Practice tracker'), 'practice-tracker');
  assert.equal(appSlug('Practice tracker', [{ slug: 'practice-tracker' }]), 'practice-tracker-2');
  assert.equal(appPath('tap-counter'), 'apps/tap-counter/index.html');

  const parsed = parseAppJson(JSON.stringify(SAMPLE_APP));
  assert.equal(parsed.name, 'Tap Counter');
  assert.equal(parsed.device, 'phone');
  assert.throws(() => parseAppJson('{"tool":"site-builder"}'), /not.*App Builder|isn’t an App Builder/i);

  const wrapped = `<!doctype html><script>window.__AB_PROJECT__ = /*__AB_PROJECT_START__*/${JSON.stringify(SAMPLE_APP)}/*__AB_PROJECT_END__*/;</script>`;
  assert.equal(JSON.parse(extractAppProjectFromHtml(wrapped)).name, 'Tap Counter');
});

test('appFrameHtml escapes script tags and produces valid standalone app HTML', async () => {
  const tricky = JSON.stringify({ ...SAMPLE_APP, name: '</script><script>alert(1)</script>' });
  const html = appFrameHtml({ name: 'Safe App' }, tricky);
  assert.match(html, /data-app-player/);
  assert.match(html, /src="\.\.\/app-player\.js"/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
  const report = await validator.validateString(html);
  assert.equal(report.valid, true, JSON.stringify(report.results));
});

test('embedded App emits valid iframe HTML, device CSS, and tracks usedApps', async () => {
  const project = newProject();
  project.apps = [{ slug: 'tap-counter', name: 'Tap Counter', device: 'phone', data: 'media:abcdef12', size: 120 }];
  const page = project.pages[0];
  const node = add(page, null, 'app');
  node.props.app = 'tap-counter';
  node.props.title = 'Tap Counter';

  const html = linesToText(pageHtml(page, project).lines);
  assert.match(html, /<iframe class="app-frame app-frame-phone" src="apps\/tap-counter\/index\.html" title="Tap Counter"><\/iframe>/);
  const report = await validator.validateString(html);
  assert.equal(report.valid, true, JSON.stringify(report.results));

  const used = cssInUse(project);
  assert.equal(used.has('app'), true);
  assert.equal(used.has('phone app'), true);
  assert.match(linesToText(siteCss(project)), /\.app-frame-phone \{/);
  assert.deepEqual(usedApps(project).map((a) => a.slug), ['tap-counter']);
  assert.equal(pagesUsingApp(project, 'tap-counter').length, 1);
  assert.equal(savesAsZip(project), true);
});

test('sites with embedded apps save as .site.zip and open back cleanly', async () => {
  const project = newProject();
  const appBytes = new TextEncoder().encode(JSON.stringify(SAMPLE_APP));
  project.apps = [{ slug: 'tap-counter', name: 'Tap Counter', device: 'phone', data: 'media:abcdef12', size: appBytes.length }];
  const node = add(project.pages[0], null, 'app');
  node.props.app = 'tap-counter';

  // Round-trip via readProject (sanitises bad entries)
  const savedJson = JSON.parse(JSON.stringify(packed(project)));
  savedJson.apps.push({ slug: '../evil', name: 'Bad', device: 'web', data: 'media:11111111' });
  const checked = readProject(savedJson);
  assert.equal(checked.apps.length, 1);
  assert.equal(checked.apps[0].slug, 'tap-counter');

  // Round-trip via .site.zip
  const built = await buildSave(project, {
    getBytes: async () => ({ bytes: appBytes, type: 'application/json' }),
  });
  assert.equal(built.zip, true);
  assert.equal(built.missing, 0);
  const stored = new Map();
  const opened = await readSiteFile(built.data, {
    hasStore: async () => true,
    putMedia: async (ref, blob) => { stored.set(ref, new Uint8Array(await blob.arrayBuffer())); return ref; },
  });
  assert.equal(opened.zip, true);
  assert.equal(opened.missing, 0);
  assert.equal(opened.project.apps.length, 1);
  assert.equal(opened.project.apps[0].slug, 'tap-counter');
  assert.deepEqual(JSON.parse(new TextDecoder().decode(stored.get('media:abcdef12'))).name, 'Tap Counter');
});
