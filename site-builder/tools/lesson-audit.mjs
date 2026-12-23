// node tools/lesson-audit.mjs [--content ../path/content] [--out /tmp/report] [--lesson slug]
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, mkdtempSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { load } from 'js-yaml';
import { actions } from './lesson-actions.mjs';
import { PLACES } from '../src/core/lesson-guide.js';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const root = resolve(arg('--content') || join(here, '../../../waypoints-tutorials/content'), 'code/site-builder');
const out = resolve(arg('--out') || mkdtempSync(join(tmpdir(), 'lesson-audit-')));
mkdirSync(out, { recursive: true });
const read = (path) => readFileSync(path, 'utf8');
const rev = (cwd) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
const site = 'http://127.0.0.1:8127/site-builder/';
const repo = 'https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/';
const lessons = readdirSync(root)
  .filter((s) => existsSync(join(root, s, 'lesson.md')))
  .map((slug) => {
    const md = read(join(root, slug, 'lesson.md'));
    const steps = md
      .split(/^## /m)
      .slice(1)
      .map((s) => {
        const title = s.split('\n')[0].trim();
        const config = load(s.match(/```step\s*([\s\S]*?)```/)[1]);
        const tool = config.tool;
        return {
          title,
          tool,
          scope: tool ? 'editor' : title === 'Change it by hand' ? 'export' : 'outside editor',
          words: s.replace(/```step[\s\S]*?```/, '').trim(),
        };
      });
    return { slug, steps, order: Number(md.match(/^order: (\d+)/m)[1]) };
  })
  .sort((a, b) => a.order - b.order);
const report = { recovery: [], builder: rev(here), tutorials: rev(root), lessons: [], issues: [] };
// Wording is reviewed, never inferred from the tick rules. A change invalidates
// that review even if the old sequence still passes.
function checkSources() {
  const snapshots = JSON.parse(read(join(here, 'lesson-sources.json')));
  const current = Object.fromEntries(
    lessons.map(({ slug }) => [
      slug,
      createHash('sha256')
        .update(read(join(root, slug, 'lesson.md')))
        .digest('hex'),
    ]),
  );
  for (const slug of new Set([...Object.keys(snapshots), ...Object.keys(current)])) {
    if (current[slug] !== snapshots[slug])
      report.issues.push({
        kind: 'coverage',
        slug,
        message: 'Source changed or missing. Review words, answers and controls against learner actions.',
        hash: current[slug],
      });
  }
}
checkSources();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
console.log(out);
async function open(slug, ctx) {
  if (!ctx) {
    ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
    await ctx.addInitScript(() => {
      delete window.showSaveFilePicker;
      delete window.showOpenFilePicker;
    });
    await ctx.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(site))
        return route.fulfill({ contentType: 'text/html', body: read(join(here, '../index.html')) });
      const file = resolve(root, url.slice(repo.length));
      if (url.startsWith(repo) && file.startsWith(root + '/') && existsSync(file))
        return route.fulfill({
          headers: { 'access-control-allow-origin': '*' },
          contentType: 'text/plain',
          body: read(file),
        });
      return route.abort();
    });
  }
  const p = await ctx.newPage();
  p.setDefaultTimeout(4000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(site + '?tutorial=' + repo + slug + '/lesson.md');
  try { await p.waitForSelector('.step .dots', { timeout: 15000 }); } catch (e) {
    const detail = await p.locator('.step').innerText({ timeout: 1000 }).catch(() => 'No lesson panel');
    await p.close(); throw Error(`${e.message}\n${detail}\n${p.errors.join('; ')}`);
  }
  return p;
}
const active = '.step .dots [aria-current=step]';
const done = (p) => p.locator(active + '.ok').isVisible();
const delay = (p) => p.waitForTimeout(1650);
const clean = (s) => s.replace(/\s+/g, ' ').trim();
async function inspect(p, row, issue) {
  const guides = row.tool.guide || [];
  const shot = await p.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const box = q('.step main');
    const overflow = Math.max(
      0,
      Math.ceil(q('.step .words').getBoundingClientRect().bottom + box.scrollTop - box.getBoundingClientRect().bottom),
    );
    const activePart = q('.words li:not(.ok)');
    const hidden = activePart && activePart.getBoundingClientRect().top >= box.getBoundingClientRect().bottom;
    const marks = [...document.querySelectorAll('.guide-ring:not([hidden]),.guide-line:not([hidden])')];
    const label = q('.guide-says:not([hidden])');
    const outside = (e) => {
      const r = e.getBoundingClientRect();
      return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
    };
    const r = marks[0]?.getBoundingClientRect();
    const x = r?.x + r?.width / 2,
      y = r?.y + r?.height / 2;
    const hit = r && document.elementFromPoint(x, y);
    return {
      overflow,
      hidden,
      label: label?.innerText,
      marks: marks.filter((e) => e.checkVisibility()).length,
      off: label && outside(label),
      x,
      y,
      hit: hit?.outerHTML.slice(0, 100),
    };
  });
  row.overflow = Math.max(row.overflow || 0, shot.overflow);
  if (shot.hidden) await issue('layout', 'Next instruction fully below panel');
  if (shot.overflow > 2) await issue('layout', 'Instructions scroll', shot.overflow + 'px');
  if (!shot.marks && !shot.label) return;
  row.guides.push(shot);
  const choices = guides.filter((g) => g.label === shot.label);
  if (shot.off || shot.marks !== 1 || !shot.hit) await issue('guide', 'Guide missing or outside screen', shot.label);
  if (!choices.length) return; // The editor may also point to a typing mistake.
  const targets = choices.flatMap((g) => [].concat(g.at).map((n) => PLACES[n]));
  const matches = await p.evaluate(
    ({ targets, x, y }) => {
      const hit = document.elementFromPoint(x, y);
      return targets.some((t) => {
        if (typeof t === 'string') return !!hit?.closest(t);
        if (t?.code) return !!hit?.closest('.yours,.typing,.row-line');
        if (hit?.closest('.editor')) return true;
        const iframe = hit?.closest('.sheet')?.querySelector('iframe');
        if (!iframe) return false;
        const b = iframe.getBoundingClientRect();
        return !!iframe.contentDocument.elementFromPoint(x - b.left, y - b.top)?.closest(t.first || t.tags);
      });
    },
    { targets, x: shot.x, y: shot.y },
  );
  if (!matches) await issue('guide', 'Guide points elsewhere: ' + shot.label, shot.hit);
}
function learner(p, row, issue, session) {
  const loc = (s) => p.locator(s).first();
  const frame = p.frameLocator('.sheet iframe');
  async function click(name, s) {
    const el = typeof s === 'string' ? loc(s) : s;
    row.moves.push(name || String(s));
    if (name) {
      await el.waitFor({ state: 'visible' });
      const label = await el.evaluate((e) =>
        [e.innerText, e.title, e.getAttribute('aria-label')].filter(Boolean).join(' '),
      );
      if (!clean(label).toLowerCase().includes(name.toLowerCase()))
        await issue('control', 'Expected ' + name, clean(label));
    }
    await el.click();
  }
  async function pause() {
    await delay(p);
    await inspect(p, row, issue);
  }
  async function type(text) {
    row.moves.push(text);
    await p.keyboard.type(text);
  }
  async function key(...keys) {
    for (const k of keys) await p.keyboard.press(k);
  }
  const code = () => click('', '.typing');
  async function pick(s, name = '') {
    await click(name, loc(s).locator('xpath=ancestor::label[1]'));
  }
  async function save() {
    const [d] = await Promise.all([p.waitForEvent('download'), click('Save', '[data-do=save]')]);
    session.saved = { name: d.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await d.path()) };
  }
  return {
    pause,
    click,
    type,
    key,
    code,
    pick,
    save,
    async checkSequence() {
      if ((await p.isVisible('.ask')) && (await p.inputValue('.typing')).includes('class="hero"')) {
        await issue('tick', 'Question already open before misspelling', await p.innerText('.to-go'));
        await click('', '[data-do=ask-2]');
        await delay(p);
        if (await done(p)) await issue('tick', 'Completed without changing hero to heroo');
      }
    },
    async heroColour() {
      await click('', '[data-do=ask-1]');
      const feedback = await p.textContent('.answer');
      if (!/space around/i.test(feedback)) await issue('result', 'Feedback does not direct learners to spacing', feedback);
    },
    async incomplete() {
      await pause();
      if (await done(p)) await issue('tick', 'Incomplete work marked done');
    },
    async see(s, text) {
      let target = frame.locator(s);
      if (text) target = target.filter({ hasText: text });
      await target.first().waitFor({ state: 'attached' });
      if (s.startsWith('img')) {
        await target.first().evaluate((img) => img.decode());
        if (!(await target.first().evaluate((img) => img.naturalWidth > 0))) throw Error('Picture did not load');
      }
    },
    async append(text) {
      await code();
      await key('Control+End');
      await type(text);
    },
    async replace(old, value) {
      await code();
      const raw = await p.inputValue('.typing'),
        at = raw.indexOf(old);
      if (at < 0) throw Error('Missing ' + old);
      await key('Control+Home');
      for (let i = 0; i < at; i++) await key('ArrowRight');
      for (let i = 0; i < old.length; i++) await key('Shift+ArrowRight');
      if (value) await type(value);
      else await key('Backspace');
    },
    async answer(i) {
      await pause();
      if (!(await done(p))) await click('', '[data-do=ask-' + i + ']');
    },
    async preview() {
      await click('Preview', '[data-do=preview]');
      await pause();
    },
    async newPage(name) {
      await click('+ Page', '[data-do=add-page]');
      await pause();
      await type(name);
      await key('Enter');
      await pause();
    },
    async add(name, text) {
      await click(name, '.tile[data-add=' + name.toLowerCase() + ']');
      await pause();
      if (text) {
        await type(text);
        await pause();
      }
    },
    panel: (name) => click(name, '#panel-' + name.toLowerCase()),
    async home() {
      await click('Home', '.pages [data-page]');
      await pause();
    },
    last: () => click('', p.locator('.pages [data-page]').last()),
    async style() {
      await click('Style', '[data-do=look]');
      await pause();
    },
    async edit(sel, text) {
      const e = frame.locator(sel).first();
      await e.scrollIntoViewIfNeeded();
      await pause();
      const r = await e.boundingBox();
      await p.mouse.dblclick(r.x + 20, r.y + r.height / 2);
      await key('Control+a');
      await type(text);
      await key('Escape');
      await pause();
    },
    async linkHome() {
      if (!(await p.locator('.props').getByText('Goes to', { exact: true }).count()))
        await issue('control', 'Goes to not found');
      const select = loc('.props select');
      await select.selectOption({ label: await select.locator('option', { hasText: 'Home' }).first().textContent() });
    },
    async changeColour() {
      const before = await p.textContent('#code');
      await this.style();
      await pick('.looks.colours input');
      await pause();
      if (!before.includes('--primary:') || before === (await p.textContent('#code')))
        await issue('result', 'CSS did not change');
    },
    async copyCard() {
      const card = loc('.tree [data-tag="article.card"]');
      if (!(await card.isVisible())) await click('', '.tree [data-tag^="div.card-row"] .twist');
      await click('Card', card);
      await pause();
      await click('Copy', '[data-tool=copy]');
    },
    async exportSite() {
      await click('Share', '[data-do=share]');
      const [zip] = await Promise.all([p.waitForEvent('download'), click('Export website', '.menu [data-do=export]')]);
      const path = await zip.path();
      const entry = (name) => execFileSync('unzip', ['-p', path, name], { encoding: 'utf8' });
      const css = entry('css/style.css').replace(/--primary:[^;]+;/, '--primary: purple;');
      const visitor = await p.context().newPage();
      try {
        for (const file of ['index.html', 'about.html']) {
          const html = entry(file);
          if (!html.includes('css/style.css')) await issue('result', 'Missing stylesheet in ' + file);
          await visitor.route('**/css/style.css', (r) => r.fulfill({ contentType: 'text/css', body: css }));
          await visitor.route('**/' + file, (r) => r.fulfill({ contentType: 'text/html', body: html }));
          await visitor.goto('http://127.0.0.1:8127/' + file);
          const colour = await visitor
            .locator('.button')
            .first()
            .evaluate((e) => getComputedStyle(e).backgroundColor);
          if (colour !== 'rgb(128, 0, 128)') await issue('result', 'Button did not turn purple in ' + file, colour);
        }
      } finally {
        await visitor.close();
      }
    },
  };
}
async function checkOpen(saved) {
  const slug = 'same-page-two-ways',
    p = await open(slug);
  try {
    await p.getByRole('button', { name: 'File', exact: true }).click();
    const [chooser] = await Promise.all([
      p.waitForEvent('filechooser'),
      p.locator('.menu').getByText('Open', { exact: true }).click(),
    ]);
    await chooser.setFiles(saved);
    await p.waitForFunction(() => document.querySelector('.typing')?.value.includes('Our walks'));
    report.reopened = true;
  } catch (e) {
    report.issues.push({ slug, kind: 'blocked', message: 'File > Open: ' + e.message.slice(0, 160) });
  } finally {
    await p.context().close();
  }
}
// Start fresh and jump straight to each step. Check prerequisite links,
// missing work, and the end-of-lesson return list independently of the walk.
async function recovery({ slug, steps }) {
  const rows = steps.filter((s) => s.tool);
  const p = await open(slug);
  const run = { slug, links: [], unfinished: [] };
  report.recovery.push(run);
  let row = rows[0];
  async function issue(kind, message, detail) {
    if (kind === 'layout' || kind === 'guide') return; // full layout evidence comes from the main walk
    const file = 'skip-' + slug + '-' + report.issues.length + '.png';
    report.issues.push({ slug, title: row.title, kind, message, detail, file });
    await p.screenshot({ path: join(out, file) });
  }
  try {
    if (row.tool.from) {
      run.fallback = await p.locator('.bring').first().innerText();
      await p.locator('[data-do=file]').click();
      await p.locator('.menu [data-do=open]').click({ trial: true });
      await p.keyboard.press('Escape');
    }
    const dots = p.locator('.dots button');
    for (const [i, s] of rows.entries()) {
      row = s;
      await dots.nth(i).click();
      await p.waitForTimeout(900);
      const link = p.locator('[data-do=uses-step]');
      if (await link.isVisible()) {
        const target = (await link.innerText()).replace(/^Go to /, '');
        await link.click();
        if ((await p.getAttribute(active, 'title')) !== target) await issue('blocked', 'Incorrect return link', target);
        run.links.push([s.title, target]);
        await dots.nth(i).click();
      }
    }
    // Where possible, finish only the last step. The others must be reachable.
    if (slug === 'whats-inside-a-component') {
      // This last step needs a section with a class. From the fallback
      // example the learner can type it without completing steps 1 to 3.
      await dots.nth(3).click();
      await p.locator('#panel-code').click();
      await p.locator('.typing').click();
      await p.keyboard.press('Control+Home');
      await p.keyboard.type('<section class="hero">\n');
      await p.keyboard.press('Control+End');
      await p.keyboard.type('\n</section>');
      await delay(p);
      await dots.last().click();
    }
    const a = learner(p, { ...row, moves: [], guides: [] }, issue, {});
    if (slug === 'same-page-two-ways') {
      await dots.first().click();
      await a.newPage('Built');
      await dots.last().click();
    }
    if (slug === 'improve-your-own-site') {
      await dots.first().click();
      await a.newPage('Trips');
      await a.add('Hero');
      await dots.last().click();
    }
    // The deliberately skipped page does not exist in this export.
    // Both exported pages are tested separately on the complete route.
    if (slug === 'one-change-whole-site') a.exportSite = async () => {};
    await actions[slug][row.title](a);
    await delay(p);
    if (!(await done(p))) return await issue('blocked', 'Final step after skipping', await p.innerText('.step'));
    const left = await p.locator('.dots button:not(.ok)').evaluateAll((es) => es.map((e) => e.title));
    for (const title of left) {
      const i = rows.findIndex((r) => r.title === title);
      await p.locator('[data-do=unfinished-' + (i + 1) + ']').click();
      if ((await p.getAttribute(active, 'title')) !== title) await issue('blocked', 'Wrong unfinished link', title);
      run.unfinished.push(title);
      await dots.last().click();
    }
    // Also check optional controls in the hints without deleting the learner's work.
    if (slug === 'same-page-two-ways' || slug === 'improve-your-own-site') {
      const preview = p.locator('[data-do=preview]');
      if ((await preview.innerText()) === 'Back to editing') await preview.click();
    }
    if (slug === 'same-page-two-ways') {
      await p.locator('[data-do=look]').click();
      await p.locator('.looks.colours').getByText('Night', { exact: true }).click({ trial: true });
      run.night = true;
    }
    if (slug === 'improve-your-own-site') {
      row = rows[1];
      await dots.nth(1).click();
      await p.locator('#panel-outline').click();
      await p.locator('.tree [data-tag=body]').click();
      for (const part of ['Card row', 'List', 'Heading', 'Paragraph']) {
        await p.locator('.tile').filter({ hasText: new RegExp('^' + part + '$') }).first().click({ trial: true });
      }
      await p.locator('.tile[data-add=cards]').click();
      await delay(p);
      if (await done(p)) await issue('tick', 'Unchanged cards accepted');
      await p.locator('[data-tool=delete]').click({ trial: true });
      run.optionalParts = true;
    }
  } catch (e) {
    await issue('recovery', e.message.slice(0, 300), await p.innerText('.step'));
  } finally {
    await p.context().close();
  }
}

// Deliberately use a different name. Does the tool accept it even when
// subsequent instructions rely on a particular tab or exported filename?
async function alternateNames(lesson) {
  const { slug } = lesson,
    row = lesson.steps.find((s) => s.tool);
  const p = await open(slug),
    run = { ...row, moves: [], guides: [] };
  async function issue(kind, message, detail) {
    if (kind === 'layout' || kind === 'guide') return;
    const file = 'alternate-' + slug + '-' + report.issues.length + '.png';
    report.issues.push({ slug, title: row.title, kind, message, detail, file });
    await p.screenshot({ path: join(out, file) });
  }
  try {
    const a = learner(p, run, issue, {});
    await a.newPage('Trips');
    if (slug === 'one-change-whole-site') {
      await a.add('Hero');
      await a.style();
      await a.pick('.looks.colours [value=night]');
      await a.home();
      if (!(await p.locator('[data-do=ask-0]').count())) return; // expected: wrong name blocks the question
      await a.answer(0);
      await delay(p);
      await a.click('Share', '[data-do=share]');
      const [zip] = await Promise.all([
        p.waitForEvent('download'),
        a.click('Export website', '.menu [data-do=export]'),
      ]);
      const files = execFileSync('unzip', ['-Z1', await zip.path()], { encoding: 'utf8' })
        .split('\n')
        .filter((f) => f.endsWith('.html'));
      if ((await done(p)) && !files.some((f) => f.endsWith('about.html')))
        await issue('tick', 'Trips accepted for About', files);
    } else if (await done(p))
      await issue('tick', 'Trips accepted for Built', await p.locator('.pages [data-page]').allInnerTexts());
  } catch (e) {
    await issue('coverage', 'Alternate name probe failed', e.message);
  } finally {
    await p.context().close();
  }
}

// Verify the detector against three changes confined to a disposable page.
async function selfTest() {
  const slug = 'type-your-first-page',
    p = await open(slug);
  const row = { ...lessons.find((l) => l.slug === slug).steps.find((s) => s.tool), moves: [], guides: [] };
  const found = new Set(),
    record = (kind) => found.add(kind);
  const a = learner(p, row, record, {});
  await delay(p);
  await inspect(p, row, record);
  if (found.size || !row.guides.length) throw Error('Self-test baseline changed');
  await p.addStyleTag({ content: '.guide-ring,.guide-line {display:none!important}' });
  await inspect(p, row, record);
  await p.locator('[data-do=step-next]').evaluate((el) => (el.textContent = 'Continue'));
  await a.click('Next', '[data-do=step-next]');
  await p.waitForTimeout(600);
  await p
    .locator('[data-do=step-back]')
    .evaluate((el) => el.addEventListener('click', (e) => e.stopImmediatePropagation(), true));
  await returnToStep(p, 0, record);
  await p.context().close();
  if (!['control', 'guide', 'blocked'].every((k) => found.has(k))) throw Error('Detected only ' + [...found]);
  console.log('Detected changed label, hidden ring and broken return');
}
async function returnToStep(p, i, issue) {
  const back = (await p.isVisible('[data-do=uses-step]')) ? 'uses-step' : 'step-back';
  await p.locator('[data-do=' + back + ']').click();
  if (!(await p.isVisible('.dots button:nth-child(' + (i + 1) + ')[aria-current]'))) {
    await issue('blocked', 'Cannot return after skipping', back);
    await p.locator('.dots button').nth(i).click();
  }
  return back;
}

async function walk(lesson, ctx) {
  const { slug, steps } = lesson;
  const rows = steps.filter((s) => s.tool);
  report.lessons.push(lesson);
  let row = rows[0],
    p;
  async function issue(kind, message, detail = '') {
    if (report.issues.some((i) => i.slug === slug && i.title === row.title && i.message === message)) return;
    const file = slug + '-' + (report.issues.length + 1) + '.png';
    report.issues.push({ kind, slug, title: row.title, message, detail, file });
    console.log(slug, row.title, kind, message, String(detail).slice(0, 85));
    if (p) await p.screenshot({ path: join(out, file) }).catch(() => {});
  }
  const session = {};
  try {
    p = await open(slug, ctx);
    const titles = await p.locator('.dots button').evaluateAll((els) => els.map((e) => e.title));
    for (const s of rows)
      if (!titles.includes(s.title) || !actions[slug]?.[s.title]) {
        row = s;
        await issue('coverage', 'Unmapped step', titles);
      }
    for (const title of Object.keys(actions[slug] || {}))
      if (!titles.includes(title)) await issue('coverage', 'Missing ' + title);
    if (!ctx && slug === 'improve-your-own-site') {
      const before = await open('whats-inside-a-component', p.context());
      const a = learner(before, { moves: [], guides: [], tool: {} }, issue, session);
      await actions['whats-inside-a-component']['Add a hero'](a);
      await a.home();
      await p.reload();
      await p.waitForSelector('.dots');
    }
    for (const [i, s] of rows.entries()) {
      row = s;
      row.moves = [];
      row.guides = [];
      const a = learner(p, row, issue, session);
      if (i === 0 && ctx && s.tool.from && (await p.isVisible('.bring')))
        await issue('blocked', 'Previous site not restored');
      try {
        if ((await p.getAttribute(active, 'title')) !== row.title) await p.locator('.dots button').nth(i).click();
        await a.pause();
        if (!process.argv.includes('--straight') && i < rows.length - 1) {
          await a.click('Next', '[data-do=step-next]');
          await p.waitForSelector('.dots button:nth-child(' + (i + 2) + ')[aria-current]');
          await p.waitForTimeout(600);
          row.returned = await returnToStep(p, i, issue);
          await a.pause();
        }
        if (
          row.tool.guide &&
          !(await p.isVisible('.ask')) &&
          !row.guides.length &&
          !(await done(p)) &&
          !(await p.isVisible('[data-do=uses-step]'))
        )
          await issue('guide', 'No initial guide', await p.innerText('.to-go'));
        await actions[slug][row.title](a);
        await delay(p);
        row.done = await done(p);
        if (!row.done) await issue('completion', 'No tick', await p.innerText('.step'));
        if (i < rows.length - 1) await a.click('Next', '[data-do=step-next]');
      } catch (e) {
        await issue('blocked', e.message.slice(0, 320), await p.innerText('.step').catch(() => ''));
      }
      console.log(slug, i + 1, row.done, row.guides.map((g) => g.label).join('|'));
    }
    if (!(await p.locator('.step footer').getByText('All done').count()))
      await issue('completion', 'Missing All done', await p.innerText('.step'));
    if (p.errors.length) await issue('error', 'Page error', p.errors);
  } catch (e) {
    await issue('blocked', e.message.slice(0, 350));
  }
  const nextContext = p?.context() || ctx;
  await p?.close(); // keep the project in localStorage, but not a running tab for each completed lesson
  return { ctx: nextContext, saved: session.saved };
}
try {
  const selected = lessons.filter((l) => !arg('--lesson') || l.slug.includes(arg('--lesson')));
  if (!selected.length) throw Error('No matching lessons');
  if (process.argv.includes('--self-test')) await selfTest();
  else if (process.argv.includes('--names-only'))
    await Promise.all(selected.filter((l) => [2, 6].includes(l.order)).map(alternateNames));
  else if (process.argv.includes('--recovery-only')) await Promise.all(selected.map(recovery));
  else if (arg('--lesson')) await Promise.all(selected.map((l) => walk(l)));
  else {
    const chain = async () => {
      let ctx;
      for (const l of selected.filter((l) => l.steps.some((s) => s.tool?.from) || l.order === 1)) {
        const result = await walk(l, ctx);
        ctx = result.ctx;
        if (l.order === 1 && result.saved) await checkOpen(result.saved);
      }
    };
    await Promise.all([
      chain(),
      ...(process.argv.includes('--straight')
        ? []
        : [...selected.map(recovery), ...selected.filter((l) => [2, 6].includes(l.order)).map(alternateNames)]),
      ...selected.filter((l) => l.order !== 1 && !l.steps.some((s) => s.tool?.from)).map((l) => walk(l)),
    ]);
  }
} finally {
  await browser.close();
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
}
for (const i of report.issues) console.log(i.kind, i.slug, i.title || '', i.message);
const all = report.lessons.flatMap((l) => l.steps);
console.log(
  all.filter((s) => s.done).length,
  'completed of',
  all.filter((s) => s.tool).length,
  'in-tool steps,',
  all.filter((s) => !s.tool).length,
  'outside,',
  report.issues.length,
  'findings',
);
if (report.issues.length) process.exitCode = 1;
