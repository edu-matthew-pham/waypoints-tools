// Does the hand checks (device-tests/README.md) by script, on phone, iPad and laptop screens, and films each one.
//
//   node tools/hand-checks.mjs --device iphone --out hand-checks       one device: iphone, ipad, android or laptop
//   node tools/hand-checks.mjs --device laptop P10 R1                  only these checks
//   --internet      only the checks that use real websites
//   --supabase      only the Supabase ones, against tests/supabase-here.sh (start it first)
//   CHROMIUM_ONLY=1 uses Chromium in place of Safari's engine, for trying a script where WebKit isn't installed
//
// Writes <out>/<device>.json and the videos beside it. tools/hand-checks-page.mjs makes the page from those.
// Leaves with 1 if any check failed.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const DEVICES = { iphone: { name: 'iPhone 15', browser: 'webkit' }, ipad: { name: 'iPad (gen 11)', browser: 'webkit' }, android: { name: 'Pixel 7' }, laptop: { view: [1300, 860] } };
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; }, flag = (n) => { const i = args.indexOf('--' + n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const key = opt('device') || 'laptop', out = resolve(opt('out') || 'hand-checks'), internet = flag('internet'), supabase = flag('supabase'), only = args, device = DEVICES[key];
if (!device) { console.error('--device is one of ' + Object.keys(DEVICES).join(', ')); process.exit(2); }
if (device.browser && !process.env.CHROMIUM_ONLY) process.env.BROWSER = device.browser; else delete process.env.BROWSER; // before helpers.mjs is read
const { page, launch, close, loadProject, openApp, BASE, ROOT } = await import('../tests/browser/helpers.mjs');
const { CHECKS } = await import('../device-tests/checks.mjs');
const { buildTemplate } = await import('../src/templates.js');
const special = supabase ? 'supabase' : internet ? 'internet' : undefined, label = special || key;
// without these the tests quietly use a stand-in, and the page would claim the real thing
const unset = supabase ? ['SUPABASE_PSQL', 'SUPABASE_AUTH', 'SUPABASE_REST', 'SUPABASE_STORAGE', 'SUPABASE_JWT'].filter((n) => !process.env[n]) : [];
if (unset.length) { console.error('Start Supabase first, with the dot:  . tests/supabase-here.sh start   Missing: ' + unset.join(', ')); process.exit(2); }
mkdirSync(out, { recursive: true });

// README.md's links open the two test apps, so the links are tested too
const README = readFileSync(join(ROOT, 'device-tests/README.md'), 'utf8'), link = (name) => README.match(new RegExp(`\\[${name}\\]\\([^)#]*(#play=[^)]+)\\)`))[1];

// The camera's picture: a code on grey, as a film Chromium reads in place of a camera
async function cameraFilm(codes) {
  const { raster, ean13 } = await import('../tests/codes.mjs'), { qrShape } = await import('../src/ui/scan-view.js');
  const pic = codes.tool ? raster(qrShape(codes.tool), 8) : ean13(codes.packet, 4, 200), W = 640, H = 480, y = Buffer.alloc(W * H, 210), left = (W - pic.w) >> 1, top = (H - pic.h) >> 1;
  for (let b = 0; b < pic.h; b++) for (let a = 0; a < pic.w; a++) y[(b + top) * W + a + left] = pic.data[(b * pic.w + a) * 4] ? 235 : 16;
  const frame = Buffer.concat([Buffer.from('FRAME\n'), y, Buffer.alloc(W * H / 2, 128)]), file = join(out, 'camera.y4m');
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), ...Array(10).fill(frame)]));
  return file;
}

// What the microphone hears: two quiet seconds, then two of a steady tone, over and over
function soundFile() {
  const rate = 48000, n = rate * 4, b = Buffer.alloc(44 + n * 2), file = join(out, 'sound.wav');
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = n / 2; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i * 2 * Math.PI * 440 / rate) * 16000), 44 + i * 2);
  writeFileSync(file, b); return file;
}

// a mark where each tap lands, so the video can be followed
const showTaps = () => addEventListener('pointerdown', (e) => {
  const dot = Object.assign(document.createElement('div'), { style: `position:fixed;left:${e.clientX - 18}px;top:${e.clientY - 18}px;width:36px;height:36px;border-radius:50%;background:rgba(255,64,120,.45);border:2px solid #ff4078;pointer-events:none;z-index:2147483647` });
  dot.popover = 'manual'; dot.style.margin = '0'; dot.style.padding = '0'; dot.style.boxSizing = 'border-box'; dot.style.inset = `${e.clientY - 18}px auto auto ${e.clientX - 18}px`;
  document.body?.append(dot); dot.showPopover?.(); setTimeout(() => dot.remove(), 500);
}, true);

async function tools(check, folder) {
  const p = await page({ ...(device.name ? { device: device.name } : { view: device.view }), video: folder }), started = Date.now(), steps = [], files = [];
  p.setDefaultTimeout(8000); await p.addInitScript(showTaps);
  const touch = !!device.name, cdp = touch && !process.env.BROWSER ? await p.context().newCDPSession(p) : null;
  const w = (n) => p.locator('.stage:not(.design)').last().locator(`[data-ab="widget:${n}"]`), ab = (n) => p.locator(`[data-ab="${n}"]`).first();
  const t = {
    p, w, ab, files: folder, view: [p.viewportSize().width, p.viewportSize().height], steps, made: (name) => files.push(name), kept: files,
    async step(did, expect, run) {
      const s = { did, expect, at: Math.max(0, (Date.now() - started) / 1000 - 0.5) }; steps.push(s);
      try { await run(); s.ok = true; } catch (e) { s.ok = false; throw e; } finally { await p.waitForTimeout(700).catch(() => {}); } // long enough to see in the video
    },
    press: async (l) => { await l.scrollIntoViewIfNeeded(); return touch ? l.tap() : l.click(); },
    button: (n) => t.press(w(n).locator('button').first()),
    menu: (n) => t.press(p.locator('.stage:not(.design)').last().locator('.mn-link').getByText(n, { exact: true })),
    sees: (n, words) => w(n).getByText(words).first().waitFor(),
    row: (words) => w('HireTable').locator('tbody tr', { hasText: words }),
    // all of it on the screen, and nothing on top of it
    async inView(n) { await p.waitForTimeout(300); const b = await w(n).boundingBox(), v = p.viewportSize(); if (!b || b.x < 0 || b.y < 0 || b.x + b.width > v.width + 1 || b.y + b.height > v.height + 1) throw new Error(`${n} isn’t all in view: ${JSON.stringify(b)} on ${v.width} × ${v.height}`); },
    async fits(inside = '.stage:not(.design)') {
      await p.waitForTimeout(200);
      const over = await p.evaluate((s) => { const el = [...document.querySelectorAll(s)].at(-1), wide = innerWidth; return [document.documentElement.scrollWidth > wide && 'the page', el.scrollWidth > el.clientWidth + 1 && s, ...[...el.querySelectorAll('.w')].filter((e) => e.offsetWidth && !e.closest('.hidden') && (e.getBoundingClientRect().right > wide + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.dataset.ab)].filter(Boolean); }, inside);
      if (over.length) throw new Error('Too wide for the screen: ' + over.join(', '));
    },
    focusIn: (n) => w(n).evaluate((e) => e.contains(document.activeElement)),
    async drag([x, y], [x2, y2]) {
      const n = 12, at = (i) => ({ x: x + (x2 - x) * i / n, y: y + (y2 - y) * i / n });
      if (cdp) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(0)] }); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(i)] }); await p.waitForTimeout(30); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } // a finger
      else { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(at(i).x, at(i).y); await p.waitForTimeout(30); } await p.mouse.up(); }
      await p.waitForTimeout(300);
    },
    open: async (hash) => { await p.goto('about:blank'); await p.goto(BASE + 'index.html' + hash); },
    records: async () => { await t.open(link('Records test')); await w('NewButton').waitFor(); },
    buttons: async () => { await t.open(link('Buttons and data test')); await w('EmailButton').waitFor(); },
    copy: async () => { await t.open(link('Records test').replace('#play=', '#open=')); await ab('tab:design').waitFor(); await p.waitForFunction(() => window.__app?.S?.project?.name === 'Records test'); },
    template: async (id, extra = {}) => { await openApp(p); await loadProject(p, { ...buildTemplate(id), ...extra }); await p.evaluate(() => window.__app.setTab('run')); await p.locator('.stage:not(.design) .w').first().waitFor(); },
    async project(is, name) { for (let i = 0; i < 50; i++) { const o = await p.evaluate((n) => window.__app.S.project.screens.flatMap((s) => s.objects).find((x) => x.name === n)?.instances[0], name); if (o && is(o)) return; await p.waitForTimeout(100); } throw new Error(`${name} didn’t change`); },
    howto: async (script) => { const { clickTop } = await import('../tests/browser/helpers.mjs'); await clickTop(p, 'howto'); await ab('howto-script').fill(script); await p.waitForFunction(() => /Works in your app/.test(document.querySelector('[data-ab="howto-check"]')?.textContent), null, { timeout: 15000 }); },
    playOver: () => p.waitForFunction(() => document.querySelector('[data-ab="howto-play"]').textContent.includes('▶'), null, { timeout: 30000 }),
    async film(name, { sound = false } = {}) {
      await p.waitForFunction(() => document.querySelector('[data-ab="howto-download"]') || /wasn’t|Nothing|stopped|Choose/.test(document.querySelector('[data-ab="howto-note"]')?.textContent), null, { timeout: 90000 });
      if (!await ab('howto-download').count()) throw new Error(await ab('howto-note').textContent());
      const [d] = await Promise.all([p.waitForEvent('download'), ab('howto-download').click()]), file = name.replace(/mp4$/, d.suggestedFilename().split('.').pop()); await d.saveAs(join(folder, file)); files.push(file);
      const probe = (stream) => spawnSync('ffprobe', ['-v', 'error', '-select_streams', stream, '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', join(folder, file)], { encoding: 'utf8' }).stdout;
      if (!(parseInt(probe('v')) > 10)) throw new Error('The video has no picture');
      if (sound) { const loud = /max_volume: (-?[\d.]+)/.exec(spawnSync('ffmpeg', ['-i', join(folder, file), '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)?.[1]; if (!(Number(loud) > -40)) throw new Error(`The video is silent (${loud} dB)`); }
    },
  };
  return t;
}

const films = (folder) => readdirSync(folder).filter((f) => f.endsWith('.webm') && statSync(join(folder, f)).size > 2000).sort((a, b) => statSync(join(folder, a)).birthtimeMs - statSync(join(folder, b)).birthtimeMs);
const plain = (e) => String(e?.message || e).replace(/\x1b\[\d+m/g, '').split('\n').filter((l) => l.trim()).slice(0, 6).join('\n');
const results = [];
for (const [n, check] of CHECKS.entries()) {
  const mine = check.needs === special && check.on.includes(key);
  if (!mine || (only.length && !only.includes(check.id))) continue;
  const name = `${label}-${n}-${check.id}`, folder = join(out, name), from = Date.now(); rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  const r = { id: check.id, title: check.title, standsIn: check.standsIn, left: check.left, folder: name, steps: [], files: [] };
  if (check.borrows) {
    const { at = '.', file, test } = check.borrows, reporter = ['--test-reporter=tap'];
    const run = spawnSync(process.execPath, ['--test', '--test-concurrency=1', '--test-timeout=300000', ...reporter, `--test-name-pattern=${test}`, `tests/browser/${file}.test.mjs`], { cwd: join(ROOT, at), encoding: 'utf8', env: { ...process.env, VIDEO: folder } });
    r.test = `${at === '.' ? 'app-builder' : 'site-builder'}/tests/browser/${file}.test.mjs`;
    // Node counts a file with no test of that name as one pass, so only a test seen by name counts, and never a skipped one
    const said = [...run.stdout.matchAll(/^\s*(ok|not ok) \d+ - (.+?)(?: # (\w+).*)?$/gm)].filter(([, , title, not]) => new RegExp(test).test(title) && !/\.mjs$/.test(title) && !not);
    const there = existsSync(join(ROOT, at, `tests/browser/${file}.test.mjs`));
    if (!said.length && there && run.status !== 0) { r.outcome = 'failed'; r.why = 'The test couldn’t start.\n' + plain((run.stdout + run.stderr).split('\n').filter((l) => !/^(TAP|# (Subtest|node:|\s*(\^|triggerUn)))/.test(l)).join('\n')); }
    else if (!said.length && check.waits) { r.outcome = 'none'; r.why = 'No test does this in this version of App Builder yet.'; }
    else if (!said.length) { r.outcome = 'failed'; r.why = `No test called “${test}” ran. Was it renamed or skipped?`; }
    else { const bad = said.some((x) => x[1] === 'not ok'); r.outcome = bad ? 'failed' : 'passed'; r.ran = said.map((x) => x[2]); if (bad) r.why = plain(/error: ([^]*?)\n\s+(?:code|stack|name|expected):/.exec(run.stdout)?.[1] || run.stdout.slice(-600)); }
  } else {
    let t; const args = [];
    if (!process.env.BROWSER) { args.push('--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'); if (check.hears) args.push('--use-file-for-fake-audio-capture=' + soundFile()); if (check.camera) args.push('--use-file-for-fake-video-capture=' + await cameraFilm(check.camera)); }
    await close(); await launch({ args });
    try { t = await tools(check, folder); await check.does(t); if (t.p.errors.length) throw new Error('The page had an error: ' + t.p.errors.join('; ')); r.outcome = 'passed'; }
    catch (e) { r.outcome = 'failed'; r.why = plain(e); await t?.p.screenshot({ path: join(folder, 'failed.png') }).then(() => r.files.push('failed.png')).catch(() => {}); }
    r.steps = t?.steps || []; r.files.push(...(t?.kept || [])); await t?.p.context().close().catch(() => {}); await close();
  }
  r.videos = films(folder).map((f, i) => { const to = `${i + 1}.webm`; if (f !== to) renameSync(join(folder, f), join(folder, to)); return to; });
  r.seconds = Math.round((Date.now() - from) / 1000); results.push(r);
  console.log(`${{ passed: '✓', failed: '✗', none: '–' }[r.outcome]} ${r.id} ${r.title} (${r.seconds}s, ${r.videos.length} video${r.videos.length === 1 ? '' : 's'})${r.why ? '\n    ' + r.why.replace(/\n/g, '\n    ') : ''}`);
}
for (const f of ['camera.y4m', 'sound.wav']) rmSync(join(out, f), { force: true });
const version = (await import('../src/version.js')).VERSION;
writeFileSync(join(out, label + '.json'), JSON.stringify({ device: label, when: new Date().toISOString(), version, results }, null, 1));
const bad = results.filter((r) => r.outcome === 'failed').length;
console.log(`${label}: ${results.filter((r) => r.outcome === 'passed').length} passed, ${bad} failed, ${results.filter((r) => r.outcome === 'none').length} with no test yet`);
process.exit(bad || !results.length ? 1 : 0);
