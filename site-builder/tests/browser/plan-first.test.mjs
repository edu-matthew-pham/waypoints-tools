// End-to-end browser tests for Plan it first in Site Builder:
// copying the plan prompt (site-only and with an app), pasting a plan with gaps, sketching pages/menu/app/journeys,
// making real starter pages, re-opening in Finish this site mode, and checking the finished site against the plan.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromCreate } from './top-bar.mjs';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const APP_AI_JS = readFileSync(fileURLToPath(new URL('../../app-ai.js', import.meta.url)), 'utf8');
const TOOL = 'http://127.0.0.1:8152/site-builder/';
const F = '```';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open() {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  await ctx.route('**', (r) => {
    const url = r.request().url();
    if (url.startsWith(TOOL + 'app-ai.js')) return r.fulfill({ contentType: 'application/javascript', body: APP_AI_JS });
    if (url.startsWith(TOOL)) return r.fulfill({ contentType: 'text/html', body: HTML });
    return r.abort();
  });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(TOOL);
  return p;
}

const clip = (p) => p.evaluate(() => navigator.clipboard.readText());

const PLAN_WITH_GAP = `${F}text
# Plan Street tool library
- For: neighbours borrowing tools

## Page Home
- Hero: Borrow tools for free
- Button Browse tools: goes to Tools
- Link How to join: goes to Join

## Page Tools
- Hero: Tools list
- App Tool finder: Search tools and log a loan
- Show more Borrowing rules: Loan length and care

## Page Join
- Hero: Become a member
- Form Membership form: Name, Email

## Page Thanks
- not in the menu
- Hero: Thanks for joining

## App Tool finder
- What it does: filters tools by category
- Screens: Browse tools, Loan a tool
- Messages with page: none

## How people use it
- Borrow a tool
  - Open Home
  - Press Browse tools
  - See Tool finder on Tools
${F}`;

const CLEAN_PLAN = PLAN_WITH_GAP.replace('- Form Membership form: Name, Email', '- Form Membership form: Name, Email\n- Link After joining: goes to Thanks');

test('plan it first: copy plan prompt, sketch with gaps, make starter pages, finish this site, and check', async () => {
  const p = await open();
  await fromCreate(p, 'ai');

  // 1. Copy site-only plan prompt, then with Include an app ticked
  await p.fill('[name=ai-what]', 'A street tool library');
  await p.click('[data-do=ai-plan]');
  await p.waitForFunction(() => document.querySelector('[data-do=ai-plan]').textContent === 'Copied');
  const sitePlanPrompt = await clip(p);
  assert.match(sitePlanPrompt, /Help me plan a small website/);
  assert.match(sitePlanPrompt, /A street tool library/);
  assert.doesNotMatch(sitePlanPrompt, /## App Tool finder/);

  await p.check('[data-do=ai-include-app]');
  await p.fill('[name=ai-app-what]', 'Search tools and log loans');
  await p.click('[data-do=ai-plan]');
  const appPlanPrompt = await clip(p);
  assert.match(appPlanPrompt, /## App Tool finder/);
  assert.match(appPlanPrompt, /Search tools and log loans/);

  // 2. Paste a plan with an unreachable page -> sketch, menu bar, sub-tabs, and gaps
  await p.click('[data-do=ai-next]');
  await p.fill('[name=ai-reply]', PLAN_WITH_GAP);
  await p.click('[data-do=ai-read]');
  assert.equal(await p.isVisible('[data-do=plan-view]'), true);
  assert.equal(await p.isVisible('[data-do=plan-menubar]'), true);
  assert.match(await p.textContent('[data-do=plan-gaps]'), /Thanks is marked “not in the menu”/);
  assert.equal(await p.textContent('[data-do=ai-make]'), 'Make these pages');
  assert.equal(await p.textContent('[data-do=ai-errors]'), 'Copy these for AI');

  // Switch to App and How people use it sub-tabs
  await p.click('[data-do="plan-show:app"]');
  assert.match(await p.textContent('[data-do=plan-app-panel]'), /Tool finder \(on Tools\)/);
  await p.click('[data-do="plan-show:uses"]');
  assert.match(await p.textContent('[data-do=plan-uses-panel]'), /Borrow a tool/);
  await p.click('[data-do="plan-show:pages"]');

  // Click a link button in the sketch to highlight target page
  await p.click('[data-do="plan-page:Home"] .plan-go >> nth=0');
  assert.equal(await p.locator('[data-do="plan-page:Tools"]').evaluate((el) => el.classList.contains('lit')), true);

  // Copy gaps for AI
  await p.click('[data-do=ai-errors]');
  assert.match(await clip(p), /Thanks is marked/);

  // 3. Fix the plan and make starter pages
  await p.fill('[name=ai-reply]', CLEAN_PLAN);
  await p.click('[data-do=ai-read]');
  assert.equal(await p.isVisible('[data-do=plan-ok]'), true);
  await p.click('[data-do=ai-make]');
  assert.equal(await p.isVisible('.window.ai'), false);
  assert.equal(await p.inputValue('.site-name'), 'Street tool library');

  // 4. Re-open Create with text / AI -> defaults to Finish this site with Include an app ticked
  await fromCreate(p, 'ai');
  assert.equal(await p.isVisible('[data-do=ai-mode-finish]'), true);
  assert.equal(await p.getAttribute('[data-do=ai-mode-finish]', 'aria-pressed'), 'true');
  assert.equal(await p.isChecked('[data-do=ai-include-app]'), true);
  await p.click('[data-do=ai-copy]');
  await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
  const finishPrompt = await clip(p);
  assert.match(finishPrompt, /Finish this site from the starter pages and agreed plan/);
  assert.match(finishPrompt, /## The starter site/);
  assert.match(finishPrompt, /## The agreed plan/);

  // 5. Paste a finished site missing Borrowing rules and Thanks -> plan-check reports missing items
  await p.uncheck('[data-do=ai-include-app]');
  await p.click('[data-do=ai-next]');
  await p.fill('[name=ai-reply]', `${F}text
# Site Street tool library
- style: Clean
- colours: Ocean
# Every page
- Navbar
- Footer
  - Paragraph: Street tool library
# Page Home
- title: Street tool library
- Hero
  - Heading 1: Borrow tools for free
# Page Tools
- title: Tools
- Hero
  - Heading 1: Tools list
# Page Join
- title: Join
- Hero
  - Heading 1: Become a member
- Form: Send
  - Short text: Name
  - Email: Email
${F}`);
  await p.click('[data-do=ai-read]');
  assert.equal(await p.isVisible('[data-do=plan-check]'), true);
  assert.match(await p.textContent('[data-do=plan-check]'), /The Thanks page/);
  assert.match(await p.textContent('[data-do=plan-check]'), /Show more “Borrowing rules” on Tools/);
  assert.equal(await p.textContent('[data-do=ai-errors]'), 'Copy what’s missing for AI');
  assert.equal(await p.textContent('[data-do=ai-make]'), 'Make it anyway');

  assert.deepEqual(p.errors, []);
});
