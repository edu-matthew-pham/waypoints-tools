// A site as text, tried with luck: made-up sites, App Builder's templates as a site's apps, and texts with slips in them.
// Each has a number, given when it fails, and the same number always makes the same one (tests/made-up.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appsText, readApps, splitApps, writeApps } from '../src/core/apps-text.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { packed, readProject } from '../src/core/tree.js';
import { appAi } from '../src/app-ai-bundle.js';
import { checkProject } from '../../app-builder/src/core/project.js';
import { TEMPLATES, buildTemplate } from '../../app-builder/src/templates.js';
import { bytesToDataUrl } from '../../shared/media.js';
import { luck, madeUpSite, slip } from './made-up.js';

const SITES = 300, SLIPS = 8, APP_SLIPS = 12;
const words = (text) => new Set(text.toLowerCase().match(/[\p{L}\d-]{2,}/gu) || []);
// Every message is on a line of the text, and is a sentence someone wrote, not the computer's own words for a crash
function clear(list, text, name) {
  const lines = text.split('\n').length;
  for (const e of list) { assert.ok(Number.isInteger(e.line) && e.line >= 1 && e.line <= lines, `${name}: line ${e.line} of ${lines}`); assert.ok(e.message && !/undefined|\[object|NaN|\bnull\b|iterable|Cannot read|is not a function/.test(e.message), `${name}: ${e.message}`); }
}

test('made-up sites go to text and back with nothing lost, events and ids included', () => {
  const kinds = new Set(); let events = 0;
  for (let n = 1; n <= SITES; n++) {
    const p = madeUpSite(n), r = readSiteText(siteText(p), { base: p });
    assert.deepEqual(r.errors, [], `site ${n}`); assert.deepEqual(packed(r.project), packed(p), `site ${n}`);
    for (const e of p.pages.flatMap((q) => q.events || [])) { events++; kinds.add(e.conds[0].type); for (const a of e.actions) kinds.add([a.type, a.operation, a.choices && 'choices'].filter(Boolean).join(' ')); }
  }
  assert.ok(events > SITES, `${events} events`); assert.deepEqual([...kinds].sort(), ['appSends', 'changeClass add', 'changeClass clear', 'changeClass match choices', 'changeClass remove', 'changeClass toggle', 'classStyle', 'classStyle choices', 'disclosure', 'pressed', 'pressedAny', 'send'], 'they use every start and action');
});

test('slips in a site’s text: a clear message, or a site that’s kept whole; never a crash, and the open site isn’t touched', () => {
  let read = 0, wrong = 0;
  for (let n = 1; n <= SITES; n++) {
    const p = madeUpSite(n), text = siteText(p), was = JSON.stringify(packed(p)), usual = readSiteText(text, { base: p }).notes.length;
    for (let k = 0; k < SLIPS; k++) {
      const name = `site ${n}, slip ${k}`, typed = slip(text, luck(n * 100 + k)); let r;
      try { r = readSiteText(typed, { base: p }); } catch (e) { assert.fail(`${name}: ${e.stack}`); }
      assert.equal(JSON.stringify(packed(p)), was, `${name}: the open site changed`); clear([...r.errors, ...r.notes], typed, name);
      if (r.errors.length) { wrong++; assert.equal(r.project, null, name); continue; }
      read++;
      const again = siteText(r.project), back = readSiteText(again, { base: r.project }); assert.deepEqual(back.errors, [], name); assert.deepEqual(packed(back.project), packed(r.project), name);
      if (typed.includes('.chosen {')) assert.match([r.project, ...r.project.pages].map((x) => x.customCss ?? '').join(), /\.chosen \{/, `${name}: the site’s CSS was left out without a word`);
      if (r.notes.length <= usual) { const have = words(again), lost = [...words(typed)].filter((w) => !have.has(w) && w !== 'event' && w !== 'text'); assert.ok(lost.length < 4, `${name}: left out without a word: ${lost.join(' ')}`); }
    }
  }
  assert.ok(read > SITES && wrong > SITES, `${read} read, ${wrong} with a message`);
});
test('what those slips found', () => {
  const p = readProject({ ...packed(madeUpSite(1)), customCss: '.a { color: red; }' }), text = siteText(p), first = (t) => { const [e] = readSiteText(t, { base: p }).errors; return e && [e.line, e.message]; };
  for (const head of ['# Sit My site', 'My site', '```']) assert.match(first(text.replace(/^.*/, head)).join(' '), /^\d+ This isn’t in the site yet/, head);
  const page = (events) => readSiteText('# Site A\n# Page Home\n- Action button, id go: Go\n' + events + '\n# Page Get clicked\n- Paragraph: Hi\n');
  const good = page('## go clicked\n- Add class on to go'); assert.deepEqual(good.errors, []); assert.deepEqual(good.project.pages.map((q) => q.name), ['Home', 'Get clicked'], 'a page named like an event, after one');
  for (const [events, message] of [['## go clicked\n- class c"hosen.background = "gold"', /c"hosen isn’t a class name/], ['## go clicked\n- constructor', /There’s no action called constructor/], ['## go clicked\n- __proto__: x', /There’s no action called __proto__/], ['## a"pp sends param level', /It’s written like: ## my-app sends param level/]]) assert.match(page(events).errors[0].message, message, events);
});

// ---- Apps ----
const built = TEMPLATES.map((t) => ({ slug: t.id, project: buildTemplate(t.id) })), files = new Map(built.map((b) => [b.slug, b.project])), texts = writeApps(files, appAi);
const site = { ...readProject(JSON.parse(readFileSync(new URL('../plans/app-size-stage-5/learn-twinkle.site.json', import.meta.url), 'utf8'))) };
site.apps = [...site.apps, ...built.map(({ slug, project }) => ({ slug, name: project.name, device: project.device || 'web', data: bytesToDataUrl(new TextEncoder().encode(JSON.stringify(project)), 'application/json') }))];
// An app with its made-up ids replaced by their order (an event's id is never used), so two copies can be compared
function sameApp(project) {
  const p = checkProject(structuredClone(project)), ids = new Map(), find = (v) => { if (v && typeof v === 'object') { if (typeof v.id === 'string' && !v.actions && !ids.has(v.id)) ids.set(v.id, `id ${ids.size}`); Object.values(v).forEach(find); } };
  for (const s of p.screens) find(s); find(p.allScreens); find(p.functions); find(p.codes);
  const swap = (v) => (Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'id' || !v.actions).map(([k, x]) => [k, ['id', 'parent', 'screen'].includes(k) ? ids.get(x) ?? x : swap(x)])) : v);
  return swap(p);
}
// What the first has, the second has too. (Text fills in what an older app left to App Builder, such as no colour)
function holds(a, b, at) {
  if (a && typeof a === 'object') { assert.ok(b && typeof b === 'object', at); if (Array.isArray(a)) assert.equal(b.length, a.length, at); for (const k of Object.keys(a)) if (a[k] !== undefined) holds(a[k], b[k], `${at}.${k}`); } else assert.equal(b, a, at);
}
test('every App Builder template, as an app in one site, goes to text and back', () => {
  const whole = siteText(site) + appsText(texts), same = splitApps(whole), r = readApps(site, same.apps, files, texts, appAi);
  assert.equal(same.apps.length, TEMPLATES.length); assert.deepEqual([r.errors, r.notes, r.changed], [[], [], []]); assert.deepEqual(r.apps, site.apps); assert.deepEqual(readSiteText(same.site, { base: site }).errors, []);
  // Now with a blank line put in each, so every one is read again
  const touched = splitApps(whole.replace(/^# App .*$/gm, '$&\n')), t = readApps(site, touched.apps, files, texts, appAi), now = writeApps(t.files, appAi);
  assert.deepEqual([t.errors, t.notes], [[], []]); assert.deepEqual(t.changed, [...files.keys()]); assert.deepEqual(t.apps.map((a) => a.slug), site.apps.map((a) => a.slug));
  for (const [slug, project] of files) { assert.equal(now.get(slug), texts.get(slug), slug); holds(sameApp(project), sameApp(t.files.get(slug)), slug); }
});
test('slips in an app’s text: a clear message, or an app that’s kept whole; never a crash', () => {
  let read = 0, wrong = 0;
  built.forEach(({ slug, project }, n) => {
    const text = texts.get(slug), was = JSON.stringify(project);
    for (let k = 0; k < APP_SLIPS; k++) {
      const name = `${slug}, slip ${k}`, typed = slip(text, luck(n * 1000 + k)); let r;
      try { r = appAi.readAppText(typed, project); } catch (e) { assert.fail(`${name}: ${e.stack}`); }
      assert.equal(JSON.stringify(project), was, `${name}: the app that’s open changed`); clear([...r.errors, ...r.notes], typed, name);
      if (r.errors.length) { wrong++; assert.equal(r.project, null, name); continue; }
      read++; const again = appAi.writeApp(r.project), back = appAi.readAppText(again, r.project); assert.deepEqual(back.errors, [], name); assert.equal(appAi.writeApp(back.project), again, name);
    }
  });
  assert.ok(read > 50 && wrong > 50, `${read} read, ${wrong} with a message`);
});
