import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { APP_PREVIEW_ESCAPE, appEditPlan, appFrameHtml, appPath, appSlug, canEditAppByLink, encodeAppForLink, extractAppProjectFromHtml, parseAppJson, replaceApp, withoutTyped } from '../src/core/apps.js';
import { canShareByLink as abCanShareByLink, decodeApp as abDecodeApp } from '../../app-builder/src/core/share-link.js';
import { readAppUploadBytes } from '../src/ui/app-upload.js';
import { makeZip } from '../../shared/zip.js';
import { add, newProject, packed, readProject, uid } from '../src/core/tree.js';
import { addPage } from '../src/core/pages.js';
import { createComponent } from '../src/core/components.js';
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
  assert.ok(!html.includes(APP_PREVIEW_ESCAPE));
  assert.ok(!appFrameHtml({ name: 'AI preview' }, tricky, { inlinePlayerJs: 'void 0;' }).includes(APP_PREVIEW_ESCAPE));
  const preview = appFrameHtml({ name: 'Safe App' }, tricky, { inlinePlayerJs: 'void 0;', previewEscape: true });
  assert.ok(preview.includes(APP_PREVIEW_ESCAPE));
  assert.match(preview, /parent\.postMessage/);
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

test('what was typed while running an app never gets into a site: from a file, a zip with a photo, or a site made before', async () => {
  const photo = 'media:0a1b2c3d', logo = 'media:11223344', rows = [{ title: 'Wonder', claimedBy: '' }];
  const saved = { ...SAMPLE_APP, appBuilder: '2.9.4', variables: [{ name: 'Books', value: rows, remember: true }], assets: [{ name: 'Logo', data: logo }], progress: { lesson: 'q' }, remembered: { Books: [{ title: 'Wonder', claimedBy: 'Zoe' }], Pics: [photo] } };
  const bytes = (t) => new TextEncoder().encode(t), plain = await readAppUploadBytes(bytes(JSON.stringify(saved)), 'swap.app.json');
  assert.equal(plain.left, true); assert.doesNotMatch(plain.jsonText, /Zoe|remembered|progress/); assert.deepEqual(JSON.parse(plain.jsonText).variables[0].value, rows, 'the rows it starts with stay');
  const zip = makeZip([{ name: 'project.json', bytes: bytes(JSON.stringify({ ...saved, mediaFiles: { [photo]: { file: 'media/0a1b2c3d.png', type: 'image/png' }, [logo]: { file: 'media/11223344.png', type: 'image/png' } } })) }, { name: 'media/0a1b2c3d.png', bytes: bytes('ZOES-PHOTO') }, { name: 'media/11223344.png', bytes: bytes('THE-LOGO') }]);
  const zipped = await readAppUploadBytes(zip, 'swap.app.zip');
  assert.equal(zipped.left, true); assert.ok(!zipped.jsonText.includes(btoa('ZOES-PHOTO')), 'a photo taken while running it'); assert.ok(zipped.jsonText.includes(btoa('THE-LOGO')), 'the app’s own picture stays');
  assert.equal(withoutTyped(SAMPLE_APP).left, false); assert.deepEqual(withoutTyped(SAMPLE_APP).project, SAMPLE_APP);
  assert.doesNotMatch(appFrameHtml({ name: 'Swap' }, JSON.stringify(saved)), /Zoe|0a1b2c3d/);
});

test('replaceApp keeps folder slug, updates metadata everywhere, preserves custom titles, and leaves Custom HTML untouched', () => {
  const project = newProject();
  project.apps = [{ slug: 'tap-counter', name: 'Tap Counter', device: 'phone', data: 'media:11111111', size: 100 }];

  // Page 1: App part with default title (matches old name) + Custom HTML iframe
  const app1 = add(project.pages[0], null, 'app');
  app1.props.app = 'tap-counter';
  app1.props.title = 'Tap Counter';
  const htmlBlock = add(project.pages[0], null, 'html');
  htmlBlock.props.html = '<iframe class="app-frame" src="apps/tap-counter/index.html" title="My hand-typed title"></iframe>';

  // Page 2: App part with custom title (must stay)
  const page2 = addPage(project, 'Play');
  const app2 = add(page2, null, 'app');
  app2.props.app = 'tap-counter';
  app2.props.title = 'Custom game title';

  // Saved component containing an App part with default title
  const sec = add(project.pages[0], null, 'section');
  const secApp = add(project.pages[0], sec.id, 'app');
  secApp.props.app = 'tap-counter';
  secApp.props.title = 'Tap Counter';
  createComponent(project, sec, 'App box', uid);

  const res = replaceApp(project, 'tap-counter', { name: 'Score Keeper', device: 'wide', data: 'media:22222222', size: 250 });
  assert.deepEqual(res, { slug: 'tap-counter', oldName: 'Tap Counter', name: 'Score Keeper' });
  assert.equal(project.apps.length, 1);
  assert.equal(project.apps[0].slug, 'tap-counter');
  assert.equal(project.apps[0].name, 'Score Keeper');
  assert.equal(project.apps[0].device, 'wide');
  assert.equal(project.apps[0].data, 'media:22222222');
  assert.equal(project.apps[0].size, 250);

  assert.equal(app1.props.title, 'Score Keeper', 'default title follows new app name');
  assert.equal(app2.props.title, 'Custom game title', 'custom title stays untouched');
  assert.equal(project.components[0].template.children.find((c) => c.type === 'app').props.title, 'Score Keeper', 'saved component title updates');
  assert.match(htmlBlock.props.html, /title="My hand-typed title"/, 'Custom HTML iframe title stays untouched');
  assert.equal(replaceApp(project, 'missing', { name: 'X', device: 'web', data: 'media:33333333' }), null);
});

test('canEditAppByLink and encodeAppForLink match App Builder’s own share-link decoder', async () => {
  const plain = { ...SAMPLE_APP, remembered: { Names: ['Zoe'] }, progress: { step: 2 } };
  const withPic = { ...SAMPLE_APP, assets: [{ name: 'cat', data: 'data:image/png;base64,AA==' }] };
  const withSound = { ...SAMPLE_APP, sounds: [{ name: 'ding', data: 'data:audio/mpeg;base64,AA==' }] };
  const withPage = { ...SAMPLE_APP, pages: [{ name: 'sim', data: 'data:text/html;base64,PGgxPkhpPC9oMT4=' }] };
  const withAllowedEmbed = {
    ...SAMPLE_APP,
    screens: [{ id: 's1', name: 'Home', objects: [{ name: 'E', kind: 'embed', instances: [{ id: 'i1', page: 'https://phet.colorado.edu/sims/html/x' }] }], events: [] }],
  };
  const withBlockedEmbed = {
    ...SAMPLE_APP,
    screens: [{ id: 's1', name: 'Home', objects: [{ name: 'E', kind: 'embed', instances: [{ id: 'i1', page: 'https://example.com/custom' }] }], events: [] }],
  };

  for (const app of [plain, withPic, withSound, withPage, withAllowedEmbed, withBlockedEmbed]) {
    assert.equal(canEditAppByLink(app), abCanShareByLink(app), 'matches App Builder canShareByLink');
  }
  assert.equal(canEditAppByLink(plain), true);
  assert.equal(canEditAppByLink(withPic), false);
  assert.equal(canEditAppByLink(withSound), false);
  assert.equal(canEditAppByLink(withPage), false);
  assert.equal(canEditAppByLink(withAllowedEmbed), true);
  assert.equal(canEditAppByLink(withBlockedEmbed), false);

  const code = await encodeAppForLink(plain);
  const decoded = await abDecodeApp(code);
  assert.equal(decoded.name, 'Tap Counter');
  assert.equal(decoded.remembered, undefined, 'typed data stripped before encoding');
  assert.equal(decoded.progress, undefined);

  const linkPlan = await appEditPlan(plain, 'https://tools.learningwaypoints.com/app-builder/');
  assert.equal(linkPlan.mode, 'link');
  assert.ok(linkPlan.url.startsWith('https://tools.learningwaypoints.com/app-builder/#open=z.'));

  const dlPlan = await appEditPlan(withPic, 'https://tools.learningwaypoints.com/app-builder/');
  assert.equal(dlPlan.mode, 'download');
  assert.equal(JSON.parse(dlPlan.jsonText).assets[0].name, 'cat');

  // With a ticket it can come straight back, and nothing has to be downloaded
  const base = 'https://tools.learningwaypoints.com/app-builder/', ticket = 'abcdef0123456789abcd';
  assert.ok((await appEditPlan(plain, base, ticket)).url.startsWith(`${base}?site=${ticket}#open=z.`));
  assert.deepEqual(await appEditPlan(withPic, base, ticket), { mode: 'pass', url: `${base}?site=${ticket}#from-site` });
  // A link would lose the maker's own Supabase project
  assert.equal((await appEditPlan({ ...plain, supabase: { url: 'https://x.supabase.co', key: 'k' } }, base, ticket)).mode, 'pass');
});
