// Online data in a real browser: the setup window and a small app reading a sheet. Google is a stand-in
// (../online-google.js), except that the browser's own rules about files and sealed frames are real.
// SHOTS=<folder> also saves a picture of each step and message.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, BASE } from './helpers.mjs';
import { previewPage } from '../../tools/online-preview.mjs';
import { LINK, ROWS, HEADINGS, fixtures } from '../online-google.js';

after(close);
const html = await previewPage(), URL_ = BASE + 'online-preview.html';
const cors = { 'access-control-allow-origin': '*' };
// google.now: what the stand-in answers with; google.asked: how many times
async function open(first = fixtures()) {
  const p = await page({ view: [900, 780], dpr: process.env.SHOTS ? 2 : 1 }), google = { now: first, asked: 0 };
  p.setDefaultTimeout(6000);
  await p.route(URL_, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await p.route('https://docs.google.com/**', (r) => {
    google.asked++;
    if (google.now === 'refused') return r.abort();
    if (typeof google.now === 'number') return r.fulfill({ status: google.now, headers: cors, body: '' });
    return r.fulfill({ contentType: 'application/javascript', headers: cors, body: google.now });
  });
  await p.goto(URL_);
  return { p, google };
}
const at = (name) => `[data-ab="online-${name}"]`;
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
async function check(p, link = LINK) {
  await p.click('#setup'); await p.fill(at('link'), link); await p.check(at('sure')); await p.click(at('check'));
}
const rows = (p) => p.locator('.stage tbody tr').count();

test('setup: tick, check, match, no form; then the app shows the rows, and a search still works', async () => {
  const { p, google } = await open();
  await p.click('#setup');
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
  await shot(p, 'problem-name');
  await p.fill(at('name:Team'), 'team'); await p.click(at('again')); await p.waitForSelector(at('use')); await p.click(at('use'));
  await shot(p, '3-form');
  await p.fill(at('form'), 'https://docs.google.com/forms/d/madeup/edit'); await p.click(at('add-form'));
  assert.match(await p.textContent(at('problem')), /isn’t a link people can fill in/);
  await p.click(at('no-form'));
  await p.waitForFunction(() => document.querySelectorAll('.stage tbody tr').length === 3);
  assert.match(await p.textContent('#state'), /^Updated \d+:\d\d/);
  await p.fill('.stage input', 'riverbend');
  await p.waitForFunction(() => document.querySelectorAll('.stage tbody tr').length === 2);
  await shot(p, 'app-loaded');
  google.now = fixtures({ rows: [...ROWS, ['2027-03-06', 'Blue', 'Riverbend', 'Away', [10, 0, 0]]] });
  await p.click('#refresh');
  await p.waitForFunction(() => document.querySelectorAll('.stage tbody tr').length === 3);
  assert.equal(google.asked, 4);
  // later, with Google out of reach: the last copy
  google.now = 'refused'; await p.reload();
  await p.waitForFunction(() => /^These may be out of date/.test(document.querySelector('#state').textContent));
  await p.waitForFunction(() => document.querySelectorAll('.stage tbody tr').length === 4);
  await shot(p, 'app-last-copy');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('each problem says what to do, and setup stays put', async () => {
  const { p, google } = await open();
  await p.click('#setup');
  for (const [name, now, link, says] of [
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
    assert.match(await p.textContent(at('problem')), says, name);
    assert.ok(await p.isEnabled(at('check')), name);
    await shot(p, 'problem-' + name);
  }
  await p.click(at('cancel')); await p.waitForSelector('.online-dlg', { state: 'detached' }); // removed just after it closes
  assert.equal(await rows(p), 1, 'the example row is still there');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('a renamed heading later: the last copy stays, and the app says which', async () => {
  const { p, google } = await open();
  await check(p); await p.click(at('use')); await p.click(at('no-form'));
  await p.waitForFunction(() => /^Updated/.test(document.querySelector('#state').textContent));
  google.now = fixtures({ headings: ['Date', 'Team', 'Opponent', 'Place', 'Start'] });
  await p.click('#refresh');
  await p.waitForFunction(() => /Can’t find the heading “Playing against”/.test(document.querySelector('#why').textContent));
  assert.equal(await rows(p), 3);
  assert.equal(await p.textContent('#refresh'), 'Try again');
  await p.close();
});

test('in a sealed frame: the example rows with a note, and Google isn’t asked', async () => {
  const { p, google } = await open();
  await check(p); await p.click(at('use')); await p.click(at('no-form'));
  await p.waitForFunction(() => /^Updated/.test(document.querySelector('#state').textContent));
  const asked = google.asked;
  const kept = await p.evaluate(() => localStorage.getItem('appbuilder.online-preview'));
  // the frame has no storage of its own, so the set-up table is given to it
  const sealed = html.replace('<body>', `<body><script>Object.defineProperty(window,'localStorage',{value:{getItem:(k)=>k==='appbuilder.online-preview'?${JSON.stringify(kept).replace(/</g, '\\u003c')}:null,setItem(){},removeItem(){}}})</script>`);
  await p.evaluate((doc) => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.id = 'sealed'; f.srcdoc = doc; document.body.append(f); }, sealed);
  const f = p.frameLocator('#sealed');
  await f.locator('#state', { hasText: 'These are example rows' }).waitFor();
  assert.equal(await f.locator('.stage tbody tr').count(), 1);
  assert.equal(google.asked, asked);
  await p.close();
});

test('a form’s answers: only as a prototype, ticked for that link, and the warning follows it into the app', async () => {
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
  await shot(p, 'prototype-3');
  await p.click(at('no-form'));
  await p.waitForFunction(() => /^Updated/.test(document.querySelector('#state').textContent));
  assert.ok(await p.locator('#note').isVisible());
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('made-up rows: straight away, from an AI’s answer, or copied for a sheet', async () => {
  const { p } = await open(), m = (n) => `[data-ab="made-${n}"]`;
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const clip = () => p.evaluate(() => navigator.clipboard.readText());
  await p.click('#made');
  assert.ok(await p.isDisabled(m('add')));
  await p.click(m('make')); await shot(p, 'made-1');
  await p.click(m('copy')); await p.waitForFunction((s) => /^Copied/.test(document.querySelector(s).textContent), m('status'));
  assert.match(await clip(), /^Date\tTeam\tAgainst\tPlace\tStart\r?\n/);
  await p.click(m('add')); assert.equal(await rows(p), 7);
  await p.click('#made'); await p.click(m('ai') + ' summary');
  await p.fill(m('about'), 'a chess club'); assert.match(await p.inputValue(m('prompt')), /a chess club/);
  await p.fill(m('back'), 'I can’t do that'); assert.match(await p.textContent(m('problem')), /needs 5 values/); assert.ok(await p.isDisabled(m('replace')));
  await p.fill(m('back'), 'Sure!\n```csv\ndate,team,against,place,start\n2027-03-01,Blue,Stonebridge,Library,9:30\n2027-03-08,Gold,Lakeside,Hall,10:00\n```');
  await shot(p, 'made-2');
  await p.click(m('replace')); assert.equal(await rows(p), 2);
  await p.click('#setup'); await p.click(at('made-up-rows'));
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
