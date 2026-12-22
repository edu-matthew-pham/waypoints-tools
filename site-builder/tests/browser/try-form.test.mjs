// Trying a form in Preview and beside typed code: Send only pretends. From the built index.html.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8131/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function start() {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 650 } })).newPage(), errors = [], asked = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**', (r) => (asked.push(r.request().url()), r.fulfill({ contentType: 'text/html', body: HTML }))); await p.goto(URL_);
  return { p, errors, asked };
}
const F = '.live-forms ', got = (p) => p.locator('.sent-note dl div').evaluateAll((d) => d.map((x) => [...x.children].map((c) => c.textContent)));

test('in Preview the boxes can be typed in, and Send shows what a server would get', async () => {
  const { p, errors, asked } = await start(); await p.click('.tile[data-add=form]'); await p.keyboard.press('Escape');
  assert.equal(await p.locator(F + 'input').count(), 0); // not while editing
  await p.click('[data-do=preview]'); const before = asked.length;
  const at = await p.frameLocator('.sheet iframe').first().locator('input').first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); });
  assert.deepEqual(await p.locator(F + 'input').first().evaluate((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]), at); // exactly over it
  const f = await p.locator('.sheet iframe').first().boundingBox(); await p.mouse.click(f.x + at[0] + 20, f.y + at[1] - 20); // the label, on the page
  await p.keyboard.type('Mia'); await p.keyboard.press('Tab'); await p.keyboard.type('mia'); await p.click(F + 'button');
  assert.equal(await p.locator('.sent-note').count(), 0); // not an email address: the browser says so
  await p.fill(F + '[type=email]', 'mia@example.com'); await p.fill(F + 'textarea', '<b>Hi</b>\nthere'); await p.click(F + 'button[type=submit]');
  assert.match(await p.textContent('.sent-note'), /Sent! \(pretend\).*Nothing was really sent/);
  assert.deepEqual((await got(p)).map(([k, v]) => [k, v.replace(/\r/g, '')]), [['your-name', 'Mia'], ['email', 'mia@example.com'], ['message', '<b>Hi</b>\nthere']]);
  assert.equal(await p.inputValue(F + 'textarea'), '<b>Hi</b>\nthere'); // still there to change
  const box = await p.locator('.sent-note').boundingBox(), area = await p.locator(F + 'textarea').boundingBox(); assert.ok(box.x > area.x + area.width);
  await p.fill(F + 'input >> nth=0', ''); assert.equal(await p.locator('.sent-note').count(), 0); // out of date, so it goes
  await p.focus(F + 'input >> nth=0'); await p.keyboard.press('Enter'); assert.deepEqual((await got(p))[0], ['your-name', 'nothing typed']);
  assert.equal(p.url(), URL_); assert.equal(asked.length, before); // nothing left the page
  await p.click('[data-width=phone]'); await p.click(F + 'button[type=submit]'); // no room beside it: under the button, all of it on the page
  const n = await p.locator('.sent-note').boundingBox(), b = await p.locator(F + 'button[type=submit]').boundingBox(), s = await p.locator('.sheet').boundingBox();
  assert.ok(n.y >= b.y + b.height && n.x >= s.x && n.x + n.width <= s.x + s.width + 1);
  await p.click('.sent-note > button'); assert.equal(await p.locator('.sent-note').count(), 0);
  await p.keyboard.press('Escape'); assert.equal(await p.locator(F + 'input').count(), 0);
  assert.deepEqual(errors, []);
});

test('undoing words in a box doesn’t undo the site', async () => {
  const { p } = await start(); await p.click('.tile[data-add=form]'); await p.keyboard.press('Escape'); await p.click('[data-do=preview]');
  await p.click(F + 'input >> nth=0'); await p.keyboard.type('Mia'); await p.keyboard.press('Control+z');
  assert.equal(await p.locator(F + 'textarea').count(), 1);
});

test('a form typed by hand: every kind of box, no name, and what’s typed stays while the code changes', async () => {
  const { p, errors } = await start(); await p.click('[data-do=write]');
  const code = `<form action="https://example.com" onsubmit="window.bad = 1"><label>Name <input name="who" required></label><input placeholder="Age" onfocus="window.bad = 1">
<label><input type="radio" name="size" value="big"> Big</label><label><input type="radio" name="size" value="small" checked> Small</label>
<label><input type="checkbox" name="news" value="yes"> News</label><select name="day"><option>Monday</option><option>Friday</option></select>
<input type="password" name="pin"><input type="hidden" name="from" value="club"><button name="go" value="1" data-do="undo"><style>.top { display: none }</style><b>Join</b><a href="javascript:window.bad = 1">!</a></button></form>`;
  await p.fill('.typing', code); await p.click(F + 'button'); assert.equal(await p.locator('.sent-note').count(), 0); // required
  await p.fill(F + '[name=who]', 'Mia'); await p.check(F + '[value=big]'); await p.check(F + '[name=news]'); await p.selectOption(F + 'select', 'Friday'); await p.fill(F + '[name=pin]', 'abc');
  await p.click(F + 'button');
  assert.deepEqual(await got(p), [['who', 'Mia'], ['size', 'big'], ['news', 'yes'], ['day', 'Friday'], ['pin', '•••'], ['from', 'club'], ['go', '1']]);
  assert.match(await p.textContent('.sent-note'), /One box has no name="…" in the code/);
  await p.fill('.typing', code.replace('</form>', '<input name="extra"></form><p>More</p>'));
  assert.equal(await p.inputValue(F + '[name=who]'), 'Mia'); assert.equal(await p.isChecked(F + '[value=big]'), true); assert.equal(await p.inputValue(F + 'select'), 'Friday'); assert.equal(await p.locator('.sent-note').count(), 0);
  assert.equal(await p.evaluate(() => window.bad), undefined); assert.equal(await p.isVisible('.top'), true); assert.equal(await p.locator(F + 'button *').count(), 0);
  await p.fill('.typing', '<p>No form</p>'); assert.equal(await p.locator(F + 'input').count(), 0);
  assert.deepEqual(errors, []);
});
