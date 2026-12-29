// Online data in a real browser: the setup window, a table's setting, and an app reading a sheet. Google is a stand-in
// (../online-google.js), except that the browser's own rules about files and sealed frames are real.
// SHOTS=<folder> also saves a picture of each step and message.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close, BASE } from './helpers.mjs';
import { LINK, SHEET, ROWS, HEADINGS, fixtures } from '../online-google.js';
import { buildTemplate } from '../../src/templates.js';

after(close);
const cors = { 'access-control-allow-origin': '*' };
const fields = ['date', 'team', 'against', 'place', 'start'].map((name) => ({ name, type: 'text' }));
const club = (source) => ({
  version: 2, name: 'Club fixtures', device: 'web', features: { level: 4 }, extensions: ['online'],
  variables: [{ name: 'Fixtures', table: { fields }, value: [{ date: '2027-02-06', team: 'Example', against: 'Example team', place: 'Example oval', start: '9:00' }], ...(source ? { source } : {}) }],
  screens: [{ id: 's1', name: 'Home', objects: [
    { name: 'Title', kind: 'text', instanceVars: [], instances: [{ id: 'title', x: 30, y: 20, w: 500, h: 40, text: 'Club fixtures' }] },
    { name: 'Search', kind: 'input', instanceVars: [], instances: [{ id: 'search', x: 30, y: 70, w: 360, h: 44, text: '', placeholder: 'Search the fixtures' }] },
    { name: 'FixtureList', kind: 'table', instanceVars: [], instances: [{ id: 'list', x: 30, y: 130, w: 740, h: 330, source: 'Fixtures' }] },
  ], events: [{ id: 'e1', else: false, conds: [{ type: 'onChanged', target: 'Search' }], actions: [{ type: 'filterView', target: 'FixtureList', field: '"any"', op: 'contains', value: 'Search.text' }], children: [] }] }],
});
const SOURCE = { kind: 'google-sheet', id: SHEET, gid: '7', columns: { date: 'Date', team: 'Team', against: 'Playing against', place: 'Place', start: 'Start' } };
// google.now: what the stand-in answers with; google.asked: how many times
async function open(first = fixtures(), source = null) {
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }), google = { now: first, asked: 0 };
  p.setDefaultTimeout(6000);
  await p.context().route('https://docs.google.com/**', (r) => {
    google.asked++;
    if (google.now === 'refused') return r.abort();
    if (typeof google.now === 'number') return r.fulfill({ status: google.now, headers: cors, body: '' });
    return r.fulfill({ contentType: 'application/javascript', headers: cors, body: google.now });
  });
  await openApp(p); await loadProject(p, club(source));
  await p.waitForSelector(ab('rows-from:Fixtures'));
  return { p, google };
}
const ab = (name) => `[data-ab="${name}"]`, at = (name) => ab('online-' + name);
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const setup = (p) => p.selectOption(ab('rows-from:Fixtures'), 'sheet');
async function check(p, link = LINK) { await setup(p); await p.fill(at('link'), link); await p.check(at('sure')); await p.click(at('check')); }
const RUN = '.view-run .stage ', rows = (p) => p.locator(RUN + 'tbody tr.lst-row').count();
const run = (p) => p.click(ab('tab:run')), design = (p) => p.click(ab('tab:design'));
const table = (p) => p.evaluate(() => window.__app.S.project.variables[0]);
const says = (p, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s)?.textContent), [RUN + '.online-bar', re.source]);
const shows = (p, n) => p.waitForFunction(([s, k]) => document.querySelectorAll(s).length === k, [RUN + 'tbody tr.lst-row', n]);

test('setup, one Undo, then the app reads the sheet: a search, Refresh, Try again and the last copy', async () => {
  const { p, google } = await open();
  await setup(p);
  assert.ok(await p.isDisabled(at('check')));
  assert.match(await p.textContent(at('fit')), /Everyone sees the same rows, and your app can’t change them/);
  assert.match(await p.textContent('.online-dlg'), /may still have a copy of its rows/);
  await p.fill(at('link'), LINK); await p.check(at('sure'));
  assert.ok(await p.isEnabled(at('check')));
  await shot(p, '1-share');
  await p.fill(at('link'), LINK + '&x'); assert.ok(await p.isDisabled(at('check')), 'a changed link needs the tick again');
  await p.fill(at('link'), LINK); await p.check(at('sure')); await p.click(at('check'));
  await p.waitForSelector(at('use'));
  assert.equal(await p.inputValue(at('name:Playing against')), 'against');
  assert.match(await p.textContent(at('blanks')), /Start is blank in 1 of 3 rows/);
  await shot(p, '2-match');
  await p.fill(at('name:Team'), 'my team'); assert.ok(await p.isDisabled(at('use')));
  assert.match(await p.textContent(at('names')), /Team: Use letters/);
  await p.fill(at('name:Team'), 'team'); await p.click(at('again')); await p.waitForSelector(at('use')); await p.click(at('use'));
  await shot(p, '3-form');
  await p.fill(at('form'), 'https://docs.google.com/forms/d/madeup/edit'); await p.click(at('add-form'));
  assert.match(await p.textContent(at('problem')), /isn’t a link people can fill in/);
  await p.fill(at('form'), 'https://docs.google.com/forms/d/e/madeup/viewform'); await p.click(at('add-form'));
  assert.equal((await table(p)).source.id, SHEET);
  const buttons = () => p.evaluate(() => window.__app.S.project.screens[0].objects.filter((o) => o.kind === 'button').map((o) => o.instances[0].text));
  assert.deepEqual(await buttons(), ['Suggest a fixture']);
  await p.locator('.rows-from').scrollIntoViewIfNeeded(); await shot(p, 'setting');
  await p.click(ab('undo'));
  assert.equal((await table(p)).source, undefined, 'one Undo takes setup back'); assert.deepEqual(await buttons(), []);
  await p.click(ab('redo')); assert.deepEqual((await table(p)).source.columns, SOURCE.columns);

  await run(p); await shows(p, 3); await says(p, /^Updated \d+:\d\d.*Refresh$/);
  await p.fill(RUN + 'input', 'riverbend'); await shows(p, 2);
  await shot(p, 'app-loaded');
  google.now = fixtures({ rows: [...ROWS, ['2027-03-06', 'Blue', 'Riverbend', 'Away', [10, 0, 0]]] });
  await p.click(at('refresh')); await shows(p, 3);
  assert.ok(await p.evaluate(() => document.activeElement?.dataset.ab === 'online-refresh'), 'Refresh keeps the focus');
  google.now = 'refused'; // later, with Google out of reach: the last copy
  await p.click('.view-run ' + ab('restart')); await says(p, /^These may be out of date.*Try again$/); await shows(p, 4);
  assert.match(await p.textContent('.view-run ' + ab('online-problem')), /Fixtures: Couldn’t open that sheet/);
  await shot(p, 'app-last-copy');
  await p.click(ab('forget-saved')); await says(p, /^Couldn’t get the fixtures.*Try again$/); await shows(p, 0);
  assert.ok(!(await p.textContent(RUN + '.tbl')).includes('No rows yet'));
  google.now = fixtures(); await p.click(at('refresh')); await shows(p, 3);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('the table’s setting: only with Online data on, and back to the app’s own rows', async () => {
  const { p } = await open(fixtures(), SOURCE);
  assert.equal(await p.locator(ab('remember:Fixtures')).count(), 0);
  await p.click(ab('field-menu:Fixtures.against')); await p.getByRole('menuitem', { name: 'Rename' }).click();
  await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('opponent'); await p.keyboard.press('Enter');
  await p.click(ab('field-menu:Fixtures.place')); await p.getByRole('menuitem', { name: 'Delete field' }).click();
  assert.deepEqual((await table(p)).source.columns, { date: 'Date', team: 'Team', opponent: 'Playing against', start: 'Start' });
  await run(p); await shows(p, 3); assert.match(await p.textContent(RUN + 'tbody'), /Riverbend/);
  await design(p); await p.selectOption(ab('rows-from:Fixtures'), 'app');
  assert.equal((await table(p)).source, undefined);
  await run(p); await shows(p, 1); assert.equal(await p.locator(RUN + '.online-bar').count(), 0);
  await design(p); await p.evaluate(() => { const q = structuredClone(window.__app.S.project); delete q.extensions; return window.__app.loadProject(q); });
  assert.equal(await p.locator(ab('rows-from:Fixtures')).count(), 0); assert.equal(await p.locator(ab('remember:Fixtures')).count(), 1);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('each problem says what to do, and setup stays put', async () => {
  const { p, google } = await open();
  await setup(p);
  for (const [name, now, link, want] of [
    ['link', null, 'https://example.org/sheet', /isn’t a link to a Google Sheet/],
    ['missing', 404, LINK, /no sheet at that link/],
    ['private', 'refused', LINK, /Most often it isn’t shared yet/],
    ['busy', 503, LINK, /busy or not working/],
    ['blocked', '<html>Blocked by your school</html>', LINK, /it wasn’t the sheet/],
    ['form-answers', fixtures({ headings: ['Timestamp', ...HEADINGS.slice(1)] }), LINK, /looks like a form’s answers/],
    ['same-heading', fixtures({ headings: ['Date', 'Team', 'Team', 'Place', 'Start'] }), LINK, /Two columns are called “Team”/],
    ['no-headings', fixtures({ headings: [], rows: [] }), LINK, /has no headings/],
  ]) {
    google.now = now;
    await p.fill(at('link'), link); await p.check(at('sure')); await p.click(at('check'));
    await p.waitForFunction((s) => document.querySelector(s).textContent !== '', at('problem'));
    assert.match(await p.textContent(at('problem')), want, name);
    assert.ok(await p.isEnabled(at('check')), name);
    await shot(p, 'problem-' + name);
  }
  await p.click(at('cancel')); await p.waitForSelector('.online-dlg', { state: 'detached' }); // removed just after it closes
  assert.equal((await table(p)).source, undefined); assert.equal(await p.inputValue(ab('rows-from:Fixtures')), 'app');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('a renamed heading later: the rows stay, and the maker reads which', async () => {
  const { p, google } = await open(fixtures(), SOURCE);
  await run(p); await shows(p, 3);
  google.now = fixtures({ headings: ['Date', 'Team', 'Opponent', 'Place', 'Start'] });
  await p.click(at('refresh')); await says(p, /^These may be out of date/);
  assert.match(await p.textContent('.view-run ' + ab('online-problem')), /Can’t find the heading “Playing against”/);
  assert.equal(await rows(p), 3);
  await p.close();
});

test('sharing says the sheet goes too, and the play link loads it, without the example rows', async () => {
  const { p, google } = await open(fixtures(), SOURCE);
  await p.click(ab('share'));
  assert.match(await p.locator('.share-panel:visible ' + ab('share-sheet')).textContent(), /Anyone with the app can open the whole spreadsheet/);
  const link = await p.inputValue(ab('share-link'));
  await p.click(ab('share-tab-html'));
  assert.match(await p.locator('.share-panel:visible').textContent(), /only load once the file is on a website/);
  const [file] = await Promise.all([p.waitForEvent('download'), p.click(ab('export-html-btn'))]), html = readFileSync(await file.path(), 'utf8');
  const q = await p.context().newPage(); google.now = 'refused';
  await q.goto(link.replace(/^.*#/, BASE + 'index.html#')); await q.locator('.online-bar', { hasText: 'Couldn’t get the fixtures' }).waitFor();
  assert.ok(!(await q.textContent('body')).includes('Example team'));
  google.now = fixtures(); await q.click(at('refresh')); await q.locator('tr.lst-row').nth(2).waitFor();
  // the same app as one file: on a website it loads the sheet; in a sealed frame, as in Site Builder's preview, it can't ask
  await q.route(BASE + 'club.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await q.goto(BASE + 'club.html'); await q.locator('tr.lst-row').nth(2).waitFor(); await q.locator('.online-bar', { hasText: 'Updated' }).waitFor();
  const asked = google.asked;
  await q.evaluate((doc) => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.id = 'sealed'; f.srcdoc = doc; document.body.append(f); }, html);
  const f = q.frameLocator('#sealed');
  await f.locator('.online-bar', { hasText: 'These are example rows. The real ones load when the app is on a website.' }).waitFor();
  assert.equal(await f.locator('tr.lst-row').count(), 1); assert.equal(google.asked, asked);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('a prototype: ticked for that link, and the app warns before it opens the form', async () => {
  const headings = ['Timestamp', ...HEADINGS.slice(1)], { p, google } = await open(fixtures({ headings }));
  const stopped = () => p.waitForFunction(() => !document.querySelector('[data-ab="online-prototype"]')?.hidden);
  await check(p); await stopped();
  await p.check(at('made-up'));
  await shot(p, 'prototype-1');
  await p.fill(at('link'), LINK.replace('0001', '0002')); // another sheet: asked again
  assert.ok(await p.locator(at('prototype')).isHidden());
  await p.check(at('sure')); await p.click(at('check')); await stopped();
  assert.equal(await p.isChecked(at('made-up')), false);
  await p.check(at('made-up'));
  google.now = fixtures({ headings: ['Timestamp', 'Email Address', 'Team', 'Place', 'Start'] });
  await p.click(at('check'));
  await p.waitForFunction((s) => /collects email addresses/.test(document.querySelector(s).textContent), at('problem'));
  google.now = fixtures({ headings });
  await p.click(at('check')); await p.click(at('use'));
  assert.match(await p.textContent(at('form-note')), /Anyone can see what you send/);
  await p.fill(at('form'), 'https://docs.google.com/forms/d/e/madeup/viewform'); await p.click(at('add-form'));
  await p.evaluate(() => { window.opened = []; window.open = (u) => { window.opened.push(u); return null; }; });
  await run(p); await says(p, /This is a test with made-up rows/);
  const press = () => p.locator(RUN + '.w-button button').click(), dlg = '.view-run .ab-dlg';
  await press();
  assert.match(await p.textContent(dlg), /Made-up answers only. They’re public.*don’t use real names/);
  await shot(p, 'prototype-warning');
  await p.click(ab('form-cancel')); assert.deepEqual(await p.evaluate(() => window.opened), []);
  await press(); await p.click(ab('form-open'));
  assert.deepEqual(await p.evaluate(() => window.opened), ['https://docs.google.com/forms/d/e/madeup/viewform']);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('made-up rows: straight away, from an AI’s answer, or copied for a sheet', async () => {
  const { p } = await open(), m = (n) => ab('made-' + n), cells = p.locator('[data-ab^="cell:Fixtures:"][data-ab$=":team"]'), made = () => p.click(ab('made-up:Fixtures'));
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const clip = () => p.evaluate(() => navigator.clipboard.readText());
  await made();
  assert.ok(await p.isDisabled(m('add')));
  await p.click(m('make')); await shot(p, 'made-1');
  await p.click(m('copy')); await p.waitForFunction((s) => /^Copied/.test(document.querySelector(s).textContent), m('status'));
  assert.match(await clip(), /^Date\tTeam\tAgainst\tPlace\tStart\r?\n/);
  await p.click(m('add')); assert.equal(await cells.count(), 7);
  await made(); await p.click(m('ai') + ' summary');
  await p.fill(m('about'), 'a chess club'); assert.match(await p.inputValue(m('prompt')), /a chess club/);
  await p.fill(m('back'), 'I can’t do that'); assert.match(await p.textContent(m('problem')), /needs 5 values/); assert.ok(await p.isDisabled(m('replace')));
  await p.fill(m('back'), 'Sure!\n```csv\ndate,team,against,place,start\n2027-03-01,Blue,Stonebridge,Library,9:30\n2027-03-08,Gold,Lakeside,Hall,10:00\n```');
  await shot(p, 'made-2');
  await p.click(m('replace')); assert.equal(await cells.count(), 2);
  await setup(p); await p.click(at('made-up-rows'));
  await p.waitForFunction((s) => /^Copied/.test(document.querySelector(s).textContent), at('made-up-rows'));
  assert.equal((await clip()).trim().split('\n').length, 7);
  await shot(p, 'made-3');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('in App Builder: Made-up rows on a table, which Undo takes back', async () => {
  const p = await page();
  await openApp(p);
  await p.fill('[data-ab="new-table-name"]', 'Loans'); await p.click('[data-ab="new-table-add"]');
  const cells = p.locator('[data-ab^="cell:Loans:"]');
  await p.click('[data-ab="made-up:Loans"]'); await p.click('[data-ab="made-make"]'); await p.click('[data-ab="made-add"]');
  assert.equal(await cells.count(), 6);
  await p.locator('.tbl-tools').scrollIntoViewIfNeeded(); await shot(p, 'made-panel');
  await p.click('[data-ab="undo"]');
  assert.equal(await cells.count(), 0);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('Band Song List: example songs, then a sheet the band changes: a new order, a changed key and a song taken out', async () => {
  const { p, google } = await open(), text = (s) => p.locator(RUN + s), names = () => p.locator(RUN + '.card-item').evaluateAll((els) => els.map((e) => e.textContent));
  const songs = (rows) => fixtures({ headings: ['Song', 'Key', 'Capo', 'Notes', 'Link', 'Who chose it'], rows });
  await loadProject(p, buildTemplate('band-songs')); await run(p);
  await text('.card-item').nth(3).waitFor(); await says(p, /^These are example rows/); await shot(p, 'band-list');
  await text('button:has-text("Open the sheet")').click(); await p.locator('.ab-toast:visible', { hasText: "isn't connected to a Google Sheet yet" }).waitFor();
  await design(p);
  await p.click(ab('online-setup:songs')); assert.equal(await p.inputValue(at('link')), ''); await shot(p, 'band-setup');
  google.now = songs([['Kettle Song', 'G', '', 'Slow start', '', 'Sam'], ['Rain on Tin', 'C', 2, '', '', 'Jo'], ['Slow Tram Home', 'D', '', '', '', 'Ali']]);
  await p.fill(at('link'), LINK); await p.check(at('sure')); await p.click(at('check')); await p.click(at('use')); await p.click(at('no-form'));
  await run(p); await says(p, /^Updated/); assert.equal((await names()).length, 3); assert.match((await names())[1], /Rain on Tin.*C, capo 2/);
  await text('button:has-text("Play")').first().click();
  await p.waitForFunction((s) => /Kettle Song[\s\S]*Next: Rain on Tin/.test(document.querySelector(s).textContent), RUN); await shot(p, 'band-song');
  await text('button:has-text("Next song")').click(); await p.waitForFunction((s) => /Next: Slow Tram Home/.test(document.querySelector(s).textContent), RUN);
  await text('button:has-text("All songs")').click();
  google.now = songs([['Slow Tram Home', 'E', '', '', '', 'Ali'], ['Kettle Song', 'G', '', 'Slow start', '', 'Sam']]);
  await p.click(at('refresh')); await p.waitForFunction((s) => document.querySelectorAll(s).length === 2, RUN + '.card-item');
  const now = await names(); assert.match(now[0], /Slow Tram HomeE/); assert.match(now[1], /Kettle SongG/);
  const [tab] = await Promise.all([p.context().waitForEvent('page'), text('button:has-text("Open the sheet")').click()]);
  assert.equal(tab.url().split('#')[0], `https://docs.google.com/spreadsheets/d/${SHEET}/edit`);
  assert.deepEqual(p.errors, []);
  await p.close();
});
