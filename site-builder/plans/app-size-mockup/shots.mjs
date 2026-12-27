// Takes the plan's pictures from the finished mock-up, and stops if something it does along the way doesn't work.
//   node plans/app-size-mockup/shots.mjs     (from site-builder/, after build.mjs)
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const BARS = { 2: 108, 3: 108, 5: 63, 7: 63, 8: 63 }; // the mock-up's own bars, so the tool under them is the size it says
const problems = [], check = (what, ok) => { if (!ok) problems.push(what); };
async function on(moment, width, height, fn) {
  const page = await browser.newPage({ viewport: { width, height: height + (BARS[moment] || 140) }, deviceScaleFactor: [3, 8].includes(moment) ? 1 : 2 }); // at 2, a headless browser draws Preview's sandboxed app at half size
  page.on('pageerror', (e) => problems.push(`${moment}: ${e.message}`));
  await page.goto(new URL('index.html#' + moment, import.meta.url).href);
  await page.waitForTimeout(2500);
  const shot = async (name, whole) => { await page.waitForTimeout(500); const at = whole ? page : page.locator('.window'); await at.screenshot({ path: path(name + '.jpg'), type: 'jpeg', quality: 70 }); };
  try { await fn(page, shot); } catch (e) { problems.push(`${moment} at ${width}: ${e.message.split('\n')[0]}`); }
  await page.close();
}
const site = (page) => page.frameLocator('iframe[title="The finished page"]'), builder = (page) => page.frameLocator('iframe[title="Site Builder"]'), app = (page) => page.frameLocator('iframe[title="App Builder"]');
const open = (f, name) => f.getByRole('button', { name: 'Full screen: ' + name, exact: true }).click();
const size = (page, id) => page.click(`[data-choice=${id}]`);

const words = (page) => page.locator('body').innerText();
await Promise.all([
  on(6, 1400, 768, async (page, shot) => {
    const f = site(page), piano = f.frameLocator('iframe'), letter = (c) => f.getByRole('button', { name: c, exact: true }).first(), marked = () => f.locator('.chosen').count();
    await piano.getByRole('button', { name: 'F', exact: true }).click(); await page.waitForTimeout(300); check('the piano lights its tip and words', await marked() === 7); await shot('6-from-the-piano');
    await letter('G').click(); await page.waitForTimeout(300); check('a letter reaches the piano', await piano.getByText('G major', { exact: false }).count() === 1); check('and marks the page', await marked() === 5);
    await shot('6-from-the-page'); await size(page, 'phone'); await letter('G').click(); await shot('6-from-the-page-phone');
  }),
  on(7, 1366, 768, async (page, shot) => {
    const f = app(page); await f.locator('[data-ab="web-page:listens:1"]').scrollIntoViewIfNeeded(); await shot('7-setting', true);
    await f.getByRole('tab', { name: /Events/ }).click(); await shot('7-events', true); await f.locator('.view-events [data-ab="item:sendToEmbed"]').first().click(); await shot('7-send', true); await f.locator('[data-ab=names-more]').click(); check('every name is still there', await f.locator('[data-ab^="name:"]:visible').count() === 28); await page.keyboard.press('Escape'); await f.getByRole('tab', { name: /Run/ }).click(); await page.waitForTimeout(400);
    await f.locator('.view-run [data-ab="widget:FBtn"] button').click(); await page.waitForTimeout(200); check('Run shows what the app sent', /The app sent param chordChosen, value F/.test(await f.locator('.wp-log').innerText()));
    await f.locator('[data-ab="page-send:showChord:G"]').click(); await shot('7-run', true); check('Run can send as the page', /G major/.test(await words(f)));
  }),
  ...[[1366, 768, ''], [1180, 820, '-tablet']].map(([w, h, end]) => on(8, w, h, async (page, shot) => {
    const f = builder(page), status = () => f.locator('.behaviour-status').innerText(); await page.waitForTimeout(2500);
    await f.frameLocator('.live-app-frame').getByRole('button', { name: 'C', exact: true }).click(); await page.waitForTimeout(300); check('Behaviour hears the app', /Added class chosen for C: 13 parts/.test(await status())); await shot('8-events' + end, true);
    await f.locator('.behaviour-trigger').first().click(); await shot('8-app-sends' + end, true); await f.locator('[data-do=save-event]').click(); check('it saves', await f.locator('.behaviour-dialog').count() === 0);
    // What a class touches
    await page.waitForTimeout(2500); await f.frameLocator('.live-app-frame').getByRole('button', { name: 'C', exact: true }).click();
    await f.locator('[data-class=chosen]').click(); await page.waitForTimeout(600); const boxes = (k) => f.locator('.class-outlines .' + k).count();
    check('the class view outlines the parts with it', await boxes('has') === 13 && await boxes('could') > 0); check('and lists its events', /Event 1 sets its background, and matches it/.test(await f.locator('.class-card').innerText())); await shot('8-class' + end, true);
    await f.frameLocator('.live-app-frame').getByRole('button', { name: 'F', exact: true }).click(); await page.waitForTimeout(700); check('the outlines follow a run', await boxes('has') === 7);
    await f.locator('[data-class=chosen]').click(); check('pressing it again closes it', await f.locator('.class-card').count() === 0); await page.waitForTimeout(500);
    await f.locator('.behaviour-action').nth(1).focus(); check('an action outlines its targets', await boxes('has') === 7 && await boxes('could') > 0);
    // The class's look, from the same window: change the rule that's there, and save it with the event
    await f.locator('.behaviour-trigger').first().click(); const gold = f.locator('input[aria-label="background of class chosen"]'); await gold.fill('khaki'); await f.getByRole('button', { name: '+ font-weight' }).click(); await f.locator('[data-do=save-event]').click(); await page.waitForTimeout(2500);
    await f.frameLocator('.live-app-frame').getByRole('button', { name: 'C', exact: true }).click(); await page.waitForTimeout(300);
    const looks = (await Promise.all(page.frames().map((x) => x.locator('.chosen').evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor + ' ' + getComputedStyle(e).borderRadius))))).flat();
    check('the table changes how the class looks, and keeps the rest', looks.length === 13 && looks.every((x) => x === 'rgb(255, 215, 0) 6px')); await shot('8-look' + end, true);
    check('the list says what the look sets', /background, outline, border-radius, font-weight/.test(await f.locator('.behaviour-action').nth(1).innerText()));
    await f.locator('.behaviour-trigger').nth(1).click(); await shot('8-buttons' + end, true); await f.locator('[data-do=save-event]').click();
    // Set class style: a colour for each chord, then a value that isn't a colour, then back to the start
    const press = async (c) => { await f.frameLocator('.live-app-frame').getByRole('button', { name: c, exact: true }).click(); await page.waitForTimeout(300); }, colours = async () => [...new Set((await Promise.all(page.frames().map((x) => x.locator('.chosen').evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor))))).flat())].join();
    await page.waitForTimeout(2500); for (const [c, rgb] of [['F', 'rgb(144, 238, 144)'], ['G', 'rgb(173, 216, 230)'], ['C', 'rgb(255, 215, 0)']]) { await press(c); check('the event sets the colour for ' + c, await colours() === rgb); }
    await f.locator('.behaviour-action').first().click(); await f.locator('.behaviour-edit-action h4').last().evaluate((e) => e.scrollIntoView({ block: 'center' })); await shot('8-style' + end, true); await f.locator('select[aria-label="Value"]').selectOption({ label: 'What the app sent' }); await f.locator('[data-do=save-event]').click(); await page.waitForTimeout(2500);
    await press('F'); check('a value that isn’t a colour changes nothing', /F isn’t right for background, so nothing changed/.test(await status()) && await colours() === 'rgb(240, 230, 140)');
    // Make the same event again from nothing
    await f.locator('.behaviour-row').first().getByRole('button', { name: /options/ }).click(); page.once('dialog', (d) => d.accept()); await f.getByRole('button', { name: 'Remove event' }).first().click();
    await f.locator('[data-do=add-event]').click(); await f.locator('select[aria-label="When"]').selectOption({ label: 'Piano chord finder sends param chordChosen' }); await f.locator('[data-do=save-event]').click(); await page.waitForTimeout(2500);
    await f.frameLocator('.live-app-frame').getByRole('button', { name: 'F', exact: true }).click(); await page.waitForTimeout(300); check('an event made here works', /Added class chosen for F: 7 parts/.test(await status()));
    // A Clear button: its word matches nothing, so nothing stays marked. Then a second event that wants the same class
    const pick = (label, option) => f.locator(`.behaviour-dialog select[aria-label="${label}"]`).selectOption({ label: option }), add = async (word) => { await f.locator('[data-do=add-event]').click(); await f.locator('input[aria-label="Button label"]').fill(word); await pick('Action', 'Add class'); };
    await add('Clear'); await pick('Action', 'Match class'); await shot('8-match' + end, true); await f.locator('[data-do=save-event]').click(); check('a Clear event saves', await f.locator('.behaviour-dialog').count() === 0); await page.waitForTimeout(2500);
    await f.frameLocator('.live-app-frame').getByRole('button', { name: 'F', exact: true }).click(); await page.waitForTimeout(300);
    const clear = page.frames().map((x) => x.getByRole('button', { name: 'Clear', exact: true })); for (const c of clear) if (await c.count()) { await c.first().click(); break; }
    await page.waitForTimeout(300); check('any other value clears the mark', /Nothing matches Clear: class chosen is off/.test(await status()));
    const marked = await Promise.all(page.frames().map((x) => x.locator('.chosen').count())); check('nothing is still marked', marked.every((n) => n === 0));
    // Two buttons can each set the same look. The last one pressed wins
    for (const [word, css] of [['Blue', 'skyblue'], ['Pink', 'pink']]) { await add(word); await pick('Action', 'Set class style'); await f.locator('input[aria-label="Change it to"]').fill(css); await f.locator('[data-do=save-event]').click(); check(word + ' saves', await f.locator('.behaviour-dialog').count() === 0); }
    await page.waitForTimeout(2500); for (const [word, css] of [['Blue', 'skyblue'], ['Pink', 'pink'], ['Blue', 'skyblue']]) { for (const x of page.frames()) { const b = x.getByRole('button', { name: word, exact: true }); if (await b.count()) { await b.first().click(); break; } } await page.waitForTimeout(200); check(word + ' sets the look', new RegExp('Set class chosen background to ' + css).test(await status())); }
    await add('Flip'); await f.locator('input[aria-label="State class"]').fill('chosen'); await pick('Action', 'Toggle class'); await f.locator('select[aria-label="Target class"]').selectOption('chord-c-use'); await f.locator('[data-do=save-event]').click();
    check('two events can’t fight over a class', /Another event controls the same button or state/.test(await f.locator('.behaviour-dialog').innerText())); await f.locator('.behaviour-dialog').getByRole('button', { name: 'Cancel' }).click();
  })),
  on(1, 1400, 768, async (page, shot) => { await shot('1-now'); await size(page, 'fitted'); await page.waitForTimeout(1000); await shot('1-fitted'); await size(page, 'phone'); await shot('1-fitted-phone'); }),
  on(4, 1400, 820, async (page, shot) => {
    const f = site(page), full = () => f.locator('.fills-screen').count(), G = f.frameLocator('iframe').getByText('G', { exact: true }).first(), top = () => f.locator('html').evaluate((e) => e.scrollTop);
    await open(f, 'Piano chord finder'); await G.click(); await shot('4-piano');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); check('Escape inside the app closes it', await full() === 0); check('the app carried on', await f.frameLocator('iframe').getByText('G major', { exact: false }).count() === 1);
    await f.locator('.text-section').evaluate((e) => e.scrollIntoView()); const was = await top();
    await open(f, 'Sing and play'); await shot('4-verse'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    check('back to the same place', await top() === was && was > 0); check('focus is back on the button', await f.locator('body').evaluate(() => document.activeElement.textContent) === 'Full screen');
    for (const [id, name] of [['tablet', '4-piano-tablet'], ['sideways', '4-piano-phone-sideways'], ['phone', '4-piano-phone']]) { await size(page, id); await open(f, 'Piano chord finder'); await shot(name); await page.keyboard.press('Escape'); }
    await size(page, 'tablet'); await open(f, 'Sing and play'); await shot('4-verse-tablet');
    check('nothing cut off in the verse', await f.locator('.fills-screen').evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1));
  }),
  on(2, 1366, 768, async (page, shot) => {
    const f = app(page); await shot('2-fit', true); await size(page, 'quiz'); await page.waitForTimeout(700); await f.locator('.side').getByText(/Start$/).first().click(); await shot('2-three-screens', true);
    await f.locator('.side').getByText(/Quiz$/).first().click(); await f.getByRole('tab', { name: /Run/ }).click(); await page.waitForTimeout(400);
    for (let i = 0; i < 3; i++) await f.locator('.view-run [data-ab="widget:GBtn"] button').click();
    await shot('2-past-the-bottom', true); check('the note shows', await f.locator('.fit-past').count() === 1);
  }),
  on(2, 1180, 820, async (page, shot) => { await shot('2-fit-tablet', true); }),
  on(3, 1366, 768, async (page, shot) => {
    const f = builder(page), choose = async (v) => { await f.locator(`[name=app-size][value=${v}]`).check({ force: true }); }, preview = () => f.getByRole('button', { name: 'Preview', exact: true }).click();
    await choose('wide'); await page.waitForTimeout(6000); await shot('3-setting', true); await preview(); await page.waitForTimeout(1500); await shot('3-wide', true); await f.getByRole('button', { name: 'Back to editing' }).click();
    await choose('whole'); await page.waitForTimeout(6000); await shot('3-whole-page-setting', true); await preview(); await page.waitForTimeout(1500); await shot('3-whole-page', true);
    const wide = (l) => l.evaluate((e) => e.offsetWidth), box = await wide(f.locator('.sheet > iframe').contentFrame().locator('.app-frame')), live = await wide(f.locator('.live-app-frame'));
    check(`the running app fills its place: ${live} of ${box}`, Math.abs(box - live) < 2);
  }),
  ...[[1366, 768, ''], [1180, 820, '-tablet']].map(([w, h, end]) => on(5, w, h, async (page, shot) => {
    const f = builder(page), view = () => f.locator('#app').getAttribute('data-view'), inPage = f.locator('.sheet > iframe').contentFrame();
    await f.locator('[name=fill]').check(); await shot('5-setting' + end, true); await f.getByRole('button', { name: 'Preview', exact: true }).click(); await page.waitForTimeout(1500);
    await open(inPage, 'Sing and play'); await shot('5-preview' + end, true);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); check('the first Escape stays in Preview', await view() === 'preview' && await inPage.locator('.fills-screen').count() === 0);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); check('the second leaves it', await view() === 'edit');
  })),
]);
await browser.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Pictures taken, and every check passed.');
