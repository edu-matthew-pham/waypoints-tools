// Browser tests: App Builder in real Chromium (Playwright), with every request answered from files on disk, so no
// server is needed. The tutorials site (lessons, their source.json, the list of tutorials) is answered from
// tests/fixtures. Run: npm run test:browser (needs `npx playwright install chromium` once).
import { chromium, devices, firefox, webkit } from 'playwright';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // app-builder/
export const BASE = 'http://127.0.0.1:8123/';                      // never contacted: answered below
export const SITE = 'https://tutorials.learningwaypoints.com/';
const TYPES = { html: 'text/html', json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', mp3: 'audio/mpeg', wav: 'audio/wav', svg: 'image/svg+xml' };

// A fixture lesson's files, as the tutorials site's source.json would give them.
export function lessonFiles(name) {
  const dir = join(ROOT, 'tests/fixtures', name), out = {};
  for (const n of readdirSync(dir)) if (statSync(join(dir, n)).isFile()) out[n] = readFileSync(join(dir, n), 'utf8').replace(/\r\n/g, '\n');
  return out;
}
// A region of a fixture's app.json, parsed.
export const region = (files, name) => JSON.parse(files['app.json'].split('// region: ' + name + '\n')[1].split('\n// endregion')[0]);

let browser = null;
// Watch it run: HEADED=1 shows the browser window; SLOWMO=300 waits that many ms between actions.
export async function launch(options = {}) {
  browser ??= await ({ firefox, webkit }[process.env.BROWSER] || chromium).launch({ headless: !process.env.HEADED, slowMo: Number(process.env.SLOWMO) || 0, args: options.args, executablePath: (!process.env.BROWSER && process.env.CHROMIUM_PATH) || undefined }); // BROWSER=webkit is Safari's engine
  return browser;
}
export async function close() {
  if (process.env.VIDEO) for (const c of browser?.contexts() || []) await c.close(); // a video is only finished when its page's context closes
  await browser?.close(); browser = null;
}

// test('…', touchHere, …): for a test that moves fingers itself
export const touchHere = { skip: process.env.BROWSER ? 'only Chromium lets a test send raw touches' : false };

// A fresh page (its own storage). lessons: { 'code/apps/x': 'fixture-name' }; list: the tutorials list to serve.
// video: a folder to record the page into (a .webm, written when its context closes; the lesson audit's --video). VIDEO=<folder>
// does the same for every page of a test run, which is how the hand checks film the tests they borrow (tools/hand-checks.mjs).
// device: one of Playwright's devices, such as 'iPhone 15', in place of view, touch and dpr.
export async function page({ view = [1300, 860], lessons = {}, list = null, noSavePicker = false, video = process.env.VIDEO || null, dpr = 1, touch = false, device = null } = {}) {
  if (device) view = [devices[device].viewport.width, devices[device].viewport.height];
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: view[0], height: view[1] }, deviceScaleFactor: dpr, acceptDownloads: true, ...(touch ? { hasTouch: true, isMobile: true } : {}), ...(device ? devices[device] : {}),
    ...(video ? { recordVideo: { dir: video, size: { width: view[0], height: view[1] } } } : {}) });
  // only Chromium lets a test read what was copied, so the others get a pretend clipboard
  if (process.env.BROWSER) await ctx.addInitScript(() => { let kept = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { kept = String(t); }, readText: async () => kept } }); });
  if (process.env.BROWSER) { const grant = ctx.grantPermissions.bind(ctx); ctx.grantPermissions = (names, o) => grant(names.filter((n) => !n.startsWith('clipboard')), o); }
  // offline, WebKit won't open a file on this computer either, so there the network is refused instead
  if (process.env.BROWSER === 'firefox') await ctx.addInitScript(() => { window.print = () => {}; }); // its print window waits for a person, and nothing else is heard until then
  if (process.env.BROWSER === 'webkit') { const refuse = (r) => r.abort(); ctx.setOffline = async (off) => {
    await (off ? ctx.route(/^https?:/, refuse) : ctx.unroute(/^https?:/, refuse));
    for (const q of ctx.pages()) await q.evaluate((o) => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !o }); dispatchEvent(new Event(o ? 'offline' : 'online')); }, off); // and the page is told
  }; }
  await ctx.route(SITE + '**', (r) => {
    const path = new URL(r.request().url()).pathname.slice(1);
    const cors = { 'access-control-allow-origin': '*' };
    if (path === 'appbuilder-tutorials.json' && list) return r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify(list) });
    const slug = path.replace(/\/source\.json$/, '');
    // a lesson: a fixture's name, or its files themselves (the lesson audit)
    if (path.endsWith('source.json') && lessons[slug]) return r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify({ title: slug, files: typeof lessons[slug] === 'string' ? lessonFiles(lessons[slug]) : lessons[slug] }) });
    return r.fulfill({ status: 404, headers: cors, body: '' });
  });
  await ctx.route(BASE + '**', (r) => {
    const path = new URL(r.request().url()).pathname.slice(1) || 'index.html';
    const file = join(ROOT, path);
    if (!existsSync(file) || statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: readFileSync(file), contentType: TYPES[path.split('.').pop()] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } }); // as GitHub Pages does
  });
  const p = await ctx.newPage();
  p.errors = [];
  // Safari's engine says this whenever a size settles a frame late; nothing has gone wrong
  p.on('pageerror', (e) => { if (!(process.env.BROWSER && /^ResizeObserver loop/.test(e.message))) p.errors.push(e.message); });
  // Those engines draw later than Chromium on a busy test machine, so a short "let it draw" wait is longer there; longer waits time something and stay
  if (process.env.BROWSER || process.env.SLOW) { const wait = p.waitForTimeout.bind(p); p.waitForTimeout = (ms) => wait(ms <= 100 ? ms + 400 : ms); }
  if (noSavePicker) await p.addInitScript(() => { delete window.showSaveFilePicker; }); // like Firefox and Safari
  return p;
}

export async function openApp(p, query = '') {
  await p.goto(BASE + 'index.html' + query);
  await p.waitForSelector("[data-ab='tab:design']");
  if (query.includes('lesson=') || query.includes('tutorial=')) await p.waitForSelector("[data-ab='tutorial']");
}
export const loadProject = (p, project) => p.evaluate((j) => window.__app.loadProject(JSON.parse(j)), JSON.stringify(project));

// Count how often the tutorial card changes sides (a flip-flopping card is a bug).
export async function watchFlips(p) {
  await p.evaluate(() => {
    window.__flips = 0;
    const card = document.querySelector('.tut');
    let was = card?.classList.contains('left');
    if (card) new MutationObserver(() => { const l = card.classList.contains('left'); if (l !== was) { window.__flips++; was = l; } }).observe(card, { attributes: true, attributeFilter: ['class'] });
  });
  return { count: () => p.evaluate(() => window.__flips), reset: () => p.evaluate(() => { window.__flips = 0; }) };
}

// The element the ring points at (marked data-ringed), and what its bubble says; null when there's no ring.
export const ring = (p) => p.evaluate(async () => {
  // it glides to its next place: look once it's there (a busy machine draws the glide late)
  await Promise.race([Promise.allSettled((document.querySelector('.tut-ring')?.getAnimations() || []).filter((a) => a instanceof CSSTransition).map((a) => a.finished)), new Promise((r) => setTimeout(r, 2000))]);
  document.querySelectorAll('[data-ringed]').forEach((e) => e.removeAttribute('data-ringed'));
  const r = document.querySelector('.tut-ring');
  if (!r?.isConnected) return null;
  const q = r.getBoundingClientRect();
  const el = document.elementsFromPoint(q.left + q.width / 2, q.top + q.height / 2).find((e) => !e.classList.contains('tut-ring') && !e.classList.contains('tut-bubble'));
  const t = el?.closest('input, textarea, select, button, li, [data-ab]') || el;
  if (!t) return null;
  t.setAttribute('data-ringed', '1');
  return { tag: t.tagName, ab: t.dataset.ab || t.tagName, caption: document.querySelector('.tut-bubble')?.textContent || '', inDialog: !!t.closest('dialog'), prop: /^prop:/.test(t.dataset.ab || '') || !!t.closest('[data-ab^="prop:"]') };
});
export const stepBuilt = (p) => p.evaluate(() => !!document.querySelector('.tut-main .tut-check.ok')?.textContent.startsWith('✓ Done'));

// A student who does only what the ring and its caption say, until the step is built (or the ring hands over to the
// checklist, or there is no ring, or it repeats itself). Returns { built, moves, stop }.
//
// slip: { kind, at } makes one typical student slip, once, at move `at` or the first suitable move after it (the
// lesson audit's --slips), then carries on following the ring. Kinds:
//   typo    types the box's value with its second letter missing (MinutesInput → MnutesInput)
//   wander  clicks another tab (Design, Events or Map) instead of what the ring points at
//   undo    presses Undo straight after doing the move
// The result then has slipped: what was done (null if the step had no suitable move).
export async function followRing(p, { maxMoves = 45, pause = 350, slip = null } = {}) {
  const seen = [];
  let slipped = null;
  const result = (r) => (slip ? { ...r, slipped } : r);
  for (let moves = 0; moves < maxMoves; moves++) {
    if (slip && !slipped && moves >= slip.at && slip.kind === 'wander' && !(await p.locator('dialog[open]').count())) { // (a tab can't be clicked under an open box)
      const tab = await p.evaluate(() => ['design', 'events', 'map'].find((t) => !document.querySelector(`[data-ab='tab:${t}']`)?.classList.contains('on') && document.querySelector(`[data-ab='tab:${t}']`)?.getAttribute('aria-selected') !== 'true'));
      if (tab) { await p.click(`[data-ab='tab:${tab}']`); slipped = 'clicked the ' + tab + ' tab'; await p.waitForTimeout(pause); }
    }
    if (await stepBuilt(p)) return result({ built: true, moves, stop: 'built' });
    await p.waitForTimeout(pause);
    const r = await ring(p);
    // the clip has shown its part: no ring, and the card gives the student's turn (the step's text has the rest)
    if (!r && await p.locator("[data-ab='tutorial-now'].own").count()) return result({ built: false, moves, stop: 'checklist' });
    if (!r) return result({ built: await stepBuilt(p), moves, stop: 'no ring' });
    const key = r.ab + '|' + r.caption;
    if (process.env.RING_TRACE) console.log(`  ${moves}: [${r.tab || ''}] ${r.ab} | ${r.caption}`);
    seen.push(key);
    if (seen.length > 3 && seen.slice(-4).every((x) => x === key)) return result({ built: false, moves, stop: 'repeats: ' + key });
    if (r.tag === 'INPUT' && /^(checkbox|radio)$/.test(await p.getAttribute('[data-ringed]', 'type') || '')) await p.click('[data-ringed]'); // a tick box: click it
    else if (/^(INPUT|TEXTAREA)$/.test(r.tag)) {
      const text = /Leave it empty\.$/.test(r.caption) ? '' : r.caption.match(/Type: (.*)$/)?.[1] ?? r.caption.match(/^(?:Type|Make a (?:variable|list) called) (\w+)/)?.[1];
      if (text == null) return result({ built: false, moves, stop: 'a box with nothing to type: ' + r.caption });
      const startAt = r.caption.match(/^Make a variable called \S+, starting at (.+?): /)?.[1];
      if (startAt != null) await p.fill("[data-ab='new-variable-value']", startAt);
      let typed = text;
      const ch = [...text], drop = ch.findIndex((c, n) => n >= 1 && /[A-Za-z]/.test(c)); // a letter, not half an emoji
      if (slip?.kind === 'typo' && !slipped && moves >= slip.at && ch.length >= 3 && drop > 0) { typed = ch.filter((_, n) => n !== drop).join(''); slipped = `typed ${typed} for ${text}`; }
      await p.fill('[data-ringed]', typed);
      await p.press('[data-ringed]', r.inDialog || r.prop ? 'Tab' : 'Enter');
    } else if (r.tag === 'SELECT') {
      const pick = r.caption.match(/Choose: (.*)$/)?.[1];
      if (!pick) return result({ built: false, moves, stop: 'a dropdown with nothing to choose: ' + r.caption });
      await p.selectOption('[data-ringed]', { label: pick });
    } else await p.click('[data-ringed]', { timeout: 3000, delay: 90 }); // as long as a person's press: the ring moves on before the button is let go
    if (slip?.kind === 'undo' && !slipped && moves >= slip.at && (await p.waitForTimeout(pause), !(await p.locator('dialog[open]').count()))) {
      await p.evaluate(() => document.activeElement?.blur());
      await p.keyboard.press('Control+z');
      slipped = 'pressed Undo after: ' + r.caption.slice(0, 60);
    }
  }
  return result({ built: await stepBuilt(p), moves: maxMoves, stop: 'too many moves' });
}

// A top-bar control inside a closed menu (File, Options, Create): open its menu first
export async function showTop(p, ab) {
  const menu = await p.evaluate((name) => {
    const el = document.querySelector(`[data-ab='${name}']`);
    return el?.closest('.top .menu[hidden]')?.closest('.menu-at')?.querySelector(':scope > button.opens')?.dataset.ab || null;
  }, ab);
  if (menu) await p.click(`[data-ab='${menu}']`);
}
export async function clickTop(p, ab) {
  await showTop(p, ab);
  await p.click(`[data-ab='${ab}']`);
}
