// Unit tests for Part 3: combined site + app AI prompt, reader, repair-one-half, missing halves, mismatched names, and unticked parity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt } from '../src/core/ai-prompt.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { appThemeForSite, attachAppToSite, buildCombinedPrompt, combinedErrorsForAi, hasAppBlock, hasAppLine, readCombinedReply, stripAppNodes } from '../src/core/site-app-ai.js';
import { appAi } from '../src/app-ai-bundle.js';
import { walk } from '../src/core/tree.js';

const GOOD_SITE = `# Site Street Tool Library
- style: Clean
- colours: Forest

# Every page
- Navbar
- Footer
  - Paragraph: Open Saturdays, 9 to 12.

# Page Home
- title: Street Tool Library
- Hero
  - Heading 1: Borrow tools on our street
  - Paragraph: Free tools for neighbours.
- App tool-finder: Find a tool to borrow

# Page How it works
- title: How it works
- Heading 1: How it works
- Paragraph: Pick a tool and bring it back clean.`;

const GOOD_APP = `# App Tool finder

- size: web
- variable clicks = 0

---

# Screen Home

- Title: text "Tool finder"; x: 24; y: 24; width: 320; height: 36
- CountText: text "Borrowed: 0"; x: 24; y: 72; width: 320; height: 32
- BorrowBtn: button "Borrow hammer"; x: 24; y: 120; width: 200; height: 44

// Count each tool borrowed.
## BorrowBtn clicked
- clicks += 1
- CountText.text = "Borrowed: {clicks}"`;

const BROKEN_APP_READ = `# App Tool finder

- size: web

# Screen Home
- ToolCards: cards; x: 20; y: 20; width: 300; height: 200

## Screen starts
- ToolCards.shows = GardenTools`;

const BROKEN_APP_RUNTIME = `# App Tool finder

- size: web
- variable total = 0

# Screen Home
- AmountIn: text input; x: 20; y: 20; width: 200; height: 40
- AddBtn: button "Add"; x: 20; y: 80; width: 120; height: 40
- Msg: text ""; x: 20; y: 140; width: 240; height: 32

## AddBtn clicked
- total = round(AmountIn.text)
- Msg.text = "Total: {total}"`;

const wrapReply = (site, app) => [
  '- Made up: Saturday opening hours.',
  site ? '\n```text\n' + site + '\n```' : '',
  app ? '\n```markdown\n' + app + '\n```' : '',
].join('\n');

test('unticked: buildPrompt and readSiteText are unchanged', () => {
  const prompt = buildPrompt({ what: 'Tool library', who: 'Neighbours', style: 'clean', colours: 'forest' });
  assert.doesNotMatch(prompt, /- App tool-finder/);
  assert.doesNotMatch(prompt, /# Part 2/);

  const res = readSiteText(GOOD_SITE);
  assert.deepEqual(Object.keys(res).sort(), ['errors', 'notes', 'project']);
  assert.equal(res.project, null);
  assert.match(res.errors[0].message, /puts an app on the page. Keep it, tick Include an app/);
});

test('combined prompt composes both tools without drift and matches theme to site colours', () => {
  assert.equal(appThemeForSite('night'), 'dark');
  assert.equal(appThemeForSite('forest'), 'warm');
  assert.equal(appThemeForSite('solarized'), 'warm');
  assert.equal(appThemeForSite('ocean'), 'light');

  const prompt = buildCombinedPrompt({
    what: 'Street tool library',
    who: 'Neighbours',
    style: 'clean',
    colours: 'night',
    appWhat: 'Search tools and log loans',
    device: 'phone',
  }, appAi);

  assert.match(prompt, /# Part 1: The site \(Site Builder\)/);
  assert.match(prompt, /# Part 2: The app \(App Builder\)/);
  assert.match(prompt, /- App tool-finder: Find a tool to borrow/);
  assert.match(prompt, /Search tools and log loans/);
  assert.match(prompt, /Screen size: `phone`/);
  assert.match(prompt, /Theme: `dark`/);
  assert.match(prompt, /App Builder Event Text syntax/);
  assert.match(prompt, /Core & Extensions only \(no Embed\)/);
});

test('hasAppBlock recognises fenced and bare # App blocks and ignores site-only text', () => {
  assert.equal(hasAppBlock(GOOD_SITE), false);
  assert.equal(hasAppBlock(wrapReply(GOOD_SITE, '')), false);
  assert.equal(hasAppBlock(wrapReply(GOOD_SITE, GOOD_APP)), true);
  assert.equal(hasAppBlock(GOOD_APP), true);
});

test('both halves good: links site and app cleanly with makeMode "both"', () => {
  const res = readCombinedReply(wrapReply(GOOD_SITE, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'both');
  assert.equal(res.hasErrors, false);
  assert.equal(res.appSlug, 'tool-finder');
  assert.deepEqual(res.linkNotes, []);
  assert.equal(res.site.errors.length, 0);
  assert.equal(res.app.errors.length, 0);
  assert.equal(res.app.problems.length, 0);

  const appNode = [...walk(res.linkedProject.pages[0])].find((f) => f.node.type === 'app')?.node;
  assert.ok(appNode);
  assert.equal(appNode.props.app, 'tool-finder');
  assert.equal(appNode.props.title, 'Find a tool to borrow');
});

test('only site good (app has read errors): Make the site without the app strips App nodes, and Copy errors asks for app only', () => {
  const res = readCombinedReply(wrapReply(GOOD_SITE, BROKEN_APP_READ), {}, appAi);
  assert.equal(res.makeMode, 'site-only');
  assert.equal(res.site.errors.length, 0);
  assert.ok(res.app.errors.length > 0);
  assert.ok(res.siteWithoutApp);
  const remainingApps = res.siteWithoutApp.pages.flatMap((p) => [...walk(p)]).filter((f) => f.node.type === 'app');
  assert.equal(remainingApps.length, 0);

  const errMsg = combinedErrorsForAi(res, appAi);
  assert.match(errMsg, /App Builder could not read/);
  assert.doesNotMatch(errMsg, /Site Builder couldn't read/);
});

test('only app good (site has read errors): blocks make and Copy errors asks for site only', () => {
  const badSite = GOOD_SITE.replace('Heading 1:', 'Headng 1:');
  const res = readCombinedReply(wrapReply(badSite, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'none');
  assert.ok(res.site.errors.length > 0);
  assert.equal(res.app.errors.length, 0);

  const errMsg = combinedErrorsForAi(res, appAi);
  assert.match(errMsg, /Site Builder couldn't read/);
  assert.doesNotMatch(errMsg, /App Builder could not read/);
});

test('app reads cleanly but tryApp finds a runtime problem: makeMode is "anyway" and Copy errors asks for app only', () => {
  const res = readCombinedReply(wrapReply(GOOD_SITE, BROKEN_APP_RUNTIME), {}, appAi);
  assert.equal(res.makeMode, 'anyway');
  assert.equal(res.app.errors.length, 0);
  assert.ok(res.app.problems.length > 0);

  const errMsg = combinedErrorsForAi(res, appAi);
  assert.match(errMsg, /something broke when it was used/);
  assert.doesNotMatch(errMsg, /Site Builder/);
});

test('repair of one half keeps the previously good half automatically', () => {
  // First paste: site good, app broken
  const first = readCombinedReply(wrapReply(GOOD_SITE, BROKEN_APP_READ), {}, appAi);
  assert.equal(first.makeMode, 'site-only');

  // Second paste: AI sends ONLY the fixed app block
  const repaired = readCombinedReply(
    wrapReply('', GOOD_APP),
    { keptSite: { project: first.site.project, notes: first.site.notes, appRefs: first.site.appRefs } },
    appAi,
  );
  assert.equal(repaired.makeMode, 'both');
  assert.equal(repaired.site.kept, true);
  assert.equal(repaired.app.kept, false);
  assert.equal(repaired.linkedProject.name, 'Street Tool Library');
  assert.equal(repaired.appSlug, 'tool-finder');

  // Reverse: app good, site broken -> repair site only
  const badSite = GOOD_SITE.replace('Heading 1:', 'Headng 1:');
  const first2 = readCombinedReply(wrapReply(badSite, GOOD_APP), {}, appAi);
  const repaired2 = readCombinedReply(
    wrapReply(GOOD_SITE, ''),
    { keptApp: first2.app },
    appAi,
  );
  assert.equal(repaired2.makeMode, 'both');
  assert.equal(repaired2.site.kept, false);
  assert.equal(repaired2.app.kept, true);
});

test('half missing: reports the missing half and asks AI for only that half', () => {
  const missingApp = readCombinedReply(wrapReply(GOOD_SITE, ''), {}, appAi);
  assert.equal(missingApp.makeMode, 'site-only');
  assert.equal(missingApp.app.missing, true);
  const askApp = combinedErrorsForAi(missingApp, appAi);
  assert.match(askApp, /app part was missing/i);
  assert.match(askApp, /tool finder/i);
  assert.doesNotMatch(askApp, /site part was missing/i);

  const missingSite = readCombinedReply(wrapReply('', GOOD_APP), {}, appAi);
  assert.equal(missingSite.makeMode, 'none');
  assert.equal(missingSite.site.missing, true);
  const askSite = combinedErrorsForAi(missingSite, appAi);
  assert.match(askSite, /site part was missing/i);
  assert.match(askSite, /- App tool-finder: Tool finder/);
  assert.doesNotMatch(askSite, /app part was missing/i);
});

test('a site that names an app without bringing it: noticed, never told to leave it out, and the AI is taught how to write one', () => {
  const site = GOOD_SITE.replace('- App tool-finder: Find a tool to borrow', '- App jam-planner, wide: Rehearsal calendar, set list and chord transposer');
  assert.equal(hasAppLine(site), true);
  assert.equal(hasAppLine(wrapReply(site, '')), true);
  assert.equal(hasAppLine(site.replace(', wide', ', huge')), true, 'with a slip in it');
  assert.equal(hasAppLine('- App ideas: none\n' + wrapReply(GOOD_SITE.replace(/- App .*\n/, ''), '')), false, 'words around the site');
  assert.equal(hasAppLine(GOOD_APP), false);

  const res = readCombinedReply(site, {}, appAi);
  assert.equal(res.makeMode, 'site-only');
  const short = combinedErrorsForAi(res, appAi), taught = combinedErrorsForAi(res, appAi, { teach: true });
  assert.match(short, /just the app .*# App jam planner/);
  assert.doesNotMatch(short, /Event Text/);
  assert.match(taught, /App Builder Event Text syntax/);
  assert.match(taught, /## App idea\njam planner: Rehearsal calendar, set list and chord transposer/);
  assert.match(combinedErrorsForAi(res, appAi, { teach: true, goal: 'Plan a jam' }), /## App idea\nPlan a jam/);
  for (const t of [short, taught]) assert.doesNotMatch(t, /Leave it out|can’t be made from text/);

  // The site has a slip too: ask for both
  const both = combinedErrorsForAi(readCombinedReply(site.replace('Heading 1:', 'Headng 1:'), {}, appAi), appAi);
  assert.match(both, /return both blocks/); assert.match(both, /the app too, in its own/); assert.doesNotMatch(both, /just the app/);
});

test('mismatched names connect automatically with a note', () => {
  const renamedSite = GOOD_SITE.replace('- App tool-finder:', '- App tool-search:');
  const res = readCombinedReply(wrapReply(renamedSite, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'both');
  assert.equal(res.appSlug, 'tool-finder');
  assert.equal(res.linkNotes.length, 1);
  assert.match(res.linkNotes[0].message, /asked for tool-search, and the app is tool-finder — connected them automatically/);

  const appNode = [...walk(res.linkedProject.pages[0])].find((f) => f.node.type === 'app')?.node;
  assert.equal(appNode.props.app, 'tool-finder');
});

test('site with no App line places the app at the end of the first page (before a trailing footer) with a note', () => {
  const noAppSite = `# Site Simple Site
# Page Home
- Heading 1: Welcome
- Paragraph: Try the app below.
- Footer
  - Paragraph: Made by us.`;
  const res = readCombinedReply(wrapReply(noAppSite, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'both');
  assert.equal(res.site.errors.length, 0);
  assert.equal(res.linkNotes.length, 1);
  assert.match(res.linkNotes[0].message, /placed at the end of Home/);

  const kids = res.linkedProject.pages[0].children;
  assert.equal(kids.at(-2).type, 'app');
  assert.equal(kids.at(-2).props.app, 'tool-finder');
  assert.equal(kids.at(-1).type, 'footer');
});

test('site naming two different apps gives a clear error', () => {
  const twoApps = GOOD_SITE + '\n- App other-app: Another app';
  const res = readCombinedReply(wrapReply(twoApps, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'none');
  assert.match(res.site.errors[0].message, /One app to a site for now/);
});

test('stripAppNodes removes nested App nodes too', () => {
  const nestedSite = `# Site Nested
# Page Home
- Hero
  - Heading 1: Hello
  - App tool-finder: Inside hero`;
  const parsed = readSiteText(nestedSite, { allowApp: true });
  const stripped = stripAppNodes(parsed.project);
  const apps = [...walk(stripped.pages[0])].filter((f) => f.node.type === 'app');
  assert.equal(apps.length, 0);
});

test('combined reply can use Show more in the site half alongside an App', () => {
  const siteWithShowMore = GOOD_SITE + '\n- Show more: Borrowing rules\n  - Paragraph: Bring tools back clean within a week.';
  const prompt = buildCombinedPrompt({ what: 'Tool library', who: 'Neighbours', appWhat: 'Find tools' }, appAi);
  assert.match(prompt, /Show more/);

  const res = readCombinedReply(wrapReply(siteWithShowMore, GOOD_APP), {}, appAi);
  assert.equal(res.makeMode, 'both');
  assert.equal(res.hasErrors, false);
  const detailsNode = res.linkedProject.pages[1].children.find((n) => n.type === 'details');
  assert.ok(detailsNode, 'Show more node should be present on page');
  assert.equal(detailsNode.props.label, 'Borrowing rules');
  assert.equal(detailsNode.children[0].props.text, 'Bring tools back clean within a week.');
});

test('CSS and Show more with a combined app; unsafe site repaired alone, app kept', () => {
  const good = GOOD_SITE.replace('- title: Street Tool Library', '- title: Street Tool Library\n- css:\n  .featured { color: purple; }').replace('  - Heading 1: Borrow tools on our street','  - Heading 1: Borrow tools on our street\n    @classes: featured').replace('- App tool-finder: Find a tool to borrow','- App tool-finder: Find a tool to borrow\n  @inline-css:\n    border: 2px solid teal;\n- Show more: Hint\n  - Paragraph: Try a hammer.');
  const bad = good.replace('color: purple;', 'background: url(https://example.test/a);');
  const first = readCombinedReply(wrapReply(bad, GOOD_APP), {}, appAi);
  assert.equal(first.makeMode,'none');
  assert.ok(first.site.errors.length); assert.deepEqual(first.app.errors,[]);
  assert.doesNotMatch(combinedErrorsForAi(first,appAi),/## The app|give me.*app again/i);
  const fixed = readCombinedReply(wrapReply(good,null), {keptApp:first.app}, appAi);
  assert.equal(fixed.makeMode,'both');
  assert.ok(fixed.app.kept); assert.equal(fixed.linkedProject.pages[0].customCss,'.featured { color: purple; }');
  assert.ok([...walk(fixed.linkedProject.pages[0])].some(({node})=>node.type==='details'));
  const prompt = buildCombinedPrompt({includeCss:true},appAi);
  assert.match(prompt,/@inline-css:/); assert.match(prompt,/# Part 2: The app/);
});
