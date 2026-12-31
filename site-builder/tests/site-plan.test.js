import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSitePlanPrompt,
  checkSitePlan,
  finishSiteGoal,
  gapsForAi,
  missingForAi,
  planIn,
  readSitePlan,
  sitePlanGaps,
  sitePlanLinks,
  starterSiteText,
} from '../src/core/site-plan.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { buildPrompt } from '../src/core/ai-prompt.js';
import { buildCombinedPrompt } from '../src/core/site-app-ai.js';
import { appAi } from '../src/app-ai-bundle.js';
import { packed, readProject } from '../src/core/tree.js';

const SAMPLE_PLAN = `# Plan Street tool library
- For: neighbours who want to see what tools we lend, when we're open, and how to join

## Page Home
- Hero: Borrow tools from your street for free
- Button Browse tools: goes to Tools
- Card row How it works: Pick a tool, Book a slot, Return it clean
- Text section Opening times: Saturdays 9–12 behind the hall
- Link How to join: goes to Join

## Page Tools
- Hero: Tools you can borrow
- App Tool finder: Search tools by name or category and log a loan
- Table Popular tools: Tool, Category, Deposit
- Show more Borrowing rules: Loan length, broken tools, late returns

## Page Join
- Hero: Become a member
- Form Membership form: Name, Email, Street, Notes
- Gallery Tool shed: Shed shelves, Workbench
- Button Back to home: goes to Home

## App Tool finder
- What it does: filters tools by category and warns if a tool is already out
- Screens: Browse tools, Loan a tool
- Messages with page: none

## How people use it
- Borrow a tool
  - Open Home
  - Press Browse tools
  - See Tool finder on Tools
- Join the library
  - Open Home
  - Press How to join
  - See Membership form on Join`;

test('planIn extracts a plan block and yields to # Site or # App', () => {
  const reply = `Here is a plan:\n\n\`\`\`text\n${SAMPLE_PLAN}\n\`\`\`\n\nWhat Site Builder can't do: nothing.`;
  const extracted = planIn(reply);
  assert.ok(extracted.startsWith('# Plan Street tool library'));
  assert.ok(!extracted.includes("What Site Builder can't do"));

  const bare = `${SAMPLE_PLAN}\n\nWhat Site Builder can't do: logins.`;
  assert.ok(!planIn(bare).includes('logins'));

  assert.equal(planIn(`# Site My site\n# Page Home\n- Heading 1: Hi`), null);
  assert.equal(planIn(`# Plan X\n\`\`\`markdown\n# App Y\n# Screen Home\n\`\`\``), null);
});

test('readSitePlan parses pages, menu flag, parts, app block, and visitor journeys', () => {
  const plan = readSitePlan(SAMPLE_PLAN);
  assert.equal(plan.name, 'Street tool library');
  assert.match(plan.about, /neighbours/);
  assert.equal(plan.pages.length, 3);
  assert.deepEqual(plan.pages.map((p) => p.name), ['Home', 'Tools', 'Join']);
  assert.equal(plan.app?.name, 'Tool finder');
  assert.equal(plan.app?.onPage, 'Tools');
  assert.deepEqual(plan.app?.screens, ['Browse tools', 'Loan a tool']);
  assert.equal(plan.uses.length, 2);
  assert.deepEqual(sitePlanLinks(plan).map((l) => `${l.from}->${l.to}`), ['Home->Tools', 'Home->Join', 'Join->Home']);
  assert.deepEqual(sitePlanGaps(plan), []);
});

test('sitePlanGaps catches unreachable pages, broken links, multiple apps, and stuck journeys', () => {
  const broken = readSitePlan(`# Plan Broken
## Page Home
- Hero: Welcome
- Button Shop: goes to MissingPage
- App One: first
## Page Secret
- not in the menu
- Hero: Hidden
- App Two: second
## How people use it
- Try it
  - Open Home
  - Press Nonexistent`);
  const gaps = sitePlanGaps(broken);
  assert.ok(gaps.some((g) => /goes to MissingPage/.test(g)));
  assert.ok(gaps.some((g) => /Secret.*not in the menu/.test(g)));
  assert.ok(gaps.some((g) => /one app per site/.test(g)));
  assert.ok(gaps.some((g) => /gets stuck/.test(g)));
  assert.match(gapsForAi(gaps), /sort these out/);
});

test('starterSiteText produces valid Site Builder text with 0 errors and working links', () => {
  const plan = readSitePlan(SAMPLE_PLAN);
  const text = starterSiteText(plan, { style: 'editorial', colours: 'forest' });
  const parsed = readSiteText(text);
  assert.deepEqual(parsed.errors, [], `unexpected starter errors: ${JSON.stringify(parsed.errors)}`);
  assert.equal(parsed.project.name, 'Street tool library');
  assert.equal(parsed.project.pages.length, 3);
  assert.ok(parsed.project.navbar, 'multi-page starter has Navbar');
  assert.ok(parsed.project.footer, 'multi-page starter has Footer');
  assert.match(text, /- Button to tools\.html: Browse tools/);
  assert.match(text, /- Link to join\.html: How to join/);
  assert.match(text, /- Email: Email/);
  assert.match(text, /- Long text: Notes/);

  // Single-page starter also parses cleanly with its own Footer
  const onePage = readSitePlan(`# Plan One page\n## Page Home\n- Hero: Hello\n- Action button Toggle: Show info`);
  const oneParsed = readSiteText(starterSiteText(onePage));
  assert.deepEqual(oneParsed.errors, []);
  assert.equal(oneParsed.project.navbar, null);
});

test('checkSitePlan finds present and missing pages, links, and planned parts', () => {
  const plan = readSitePlan(SAMPLE_PLAN);
  const partialSite = readSiteText(`# Site Street tool library
- style: Clean
- colours: Ocean
# Every page
- Navbar
- Footer
  - Paragraph: Hi
# Page Home
- title: Home
- Hero
  - Heading 1: Welcome
- Card row
  - Card
    - Heading 3: Pick
# Page Tools
- title: Tools
- Hero
  - Heading 1: Tools
- Table
  | Tool | Category |
  | Drill | Power |
`).project;

  const check = checkSitePlan(plan, partialSite);
  assert.ok(check.found.includes('The Home page'));
  assert.ok(check.found.includes('The Tools page'));
  assert.ok(check.missing.includes('The Join page'));
  assert.ok(check.missing.some((m) => /Show more “Borrowing rules” on Tools/.test(m)));
  assert.ok(check.missing.some((m) => /App “Tool finder” on Tools/.test(m)));
  assert.match(missingForAi(check.missing), /The Join page/);
});

test('prompts include App section only when includeApp is true, and finishFrom embeds starter + plan', () => {
  const siteOnly = buildSitePlanPrompt({ what: 'A bakery', who: 'Locals', includeApp: false });
  assert.match(siteOnly, /# Plan Street tool library/);
  assert.doesNotMatch(siteOnly, /## App Tool finder/);

  const withApp = buildSitePlanPrompt({ what: 'A bakery', who: 'Locals', includeApp: true, appWhat: 'Order calculator' });
  assert.match(withApp, /## App Tool finder/);
  assert.match(withApp, /Order calculator/);

  const goal = finishSiteGoal({ starterText: '# Site Bakery\n# Page Home\n- Hero\n  - Heading 1: Bakery', planText: '# Plan Bakery', extra: 'Warm tone', includeApp: true });
  assert.match(buildPrompt({ finishFrom: goal }), /## The starter site[\s\S]*## The agreed plan/);
  assert.match(buildCombinedPrompt({ finishFrom: goal, appWhat: 'Order calculator' }, appAi), /## The agreed plan/);
});

test('project.plan round-trips through packed and readProject, and v26 files still open', () => {
  const plan = readSitePlan(SAMPLE_PLAN);
  const proj = readSiteText(starterSiteText(plan)).project;
  proj.plan = SAMPLE_PLAN;
  const saved = packed(proj);
  assert.equal(saved.plan, SAMPLE_PLAN);
  const reopened = readProject(saved);
  assert.equal(reopened.plan, SAMPLE_PLAN);

  // Older v26 file without plan still opens cleanly
  const old = { ...saved, version: 26 };
  delete old.plan;
  const reopenedOld = readProject(old);
  assert.equal(reopenedOld.plan, undefined);
});
