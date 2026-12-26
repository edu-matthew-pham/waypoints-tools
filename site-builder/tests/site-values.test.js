// Site values: a list the whole site shares, Show when on a part, {Site.name} in words, and the actions that change them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readProject, packed, newProject } from '../src/core/tree.js';
import { readSaved, saveText } from '../src/core/file.js';
import { decodeSite, encodeSite } from '../src/core/share-link.js';
import { linesToText, pageHtml, siteFiles } from '../src/core/generate.js';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { NAME, parseWhen, readPlain, readShowWhen, readValues, renameValue, usesOf, whenText, written } from '../src/core/site-values.js';

const TEXT = `# Site Trail
- event text: 3
- style: Clean
- colours: Forest
- value expert = false
- value found = 0 (remembered)
- value team = "Red \\"A\\" team"

# Page Home
- title: Trail
- Paragraph: You have found **{Site.found} of 6**, {Site.team}. {Site.gone} and [a link](https://x.test/{Site.found}).
- Text section, id notes
  @show when: Site.expert == true
  - Paragraph: Expert notes
- Action button, id find: Found it
  @show when: Site.found < 6
- Action button, id again: Start again

## find clicked
- Site.found += 1
- Site.expert = true

## again clicked
- Reset Site

# Page Explore
- title: Explore
- Paragraph: Well done
  @show when: Site.found >= 6

# Page Plain
- title: Plain
- Paragraph: Nothing shared here
`;
const read = (text, options) => { const r = readSiteText(text, options); assert.deepEqual(r.errors, []); return r.project; };
const wrong = (from, to) => readSiteText(TEXT.replace(from, to)).errors.map((e) => `${e.line}: ${e.message}`);
const page = (site, i = 0) => linesToText(pageHtml(site.pages[i], site).lines);

test('a site’s values, Show when and events read from text and come back the same', () => {
  const site = read(TEXT);
  assert.deepEqual(site.values, [{ name: 'expert', start: false }, { name: 'found', start: 0, keep: true }, { name: 'team', start: 'Red "A" team' }]);
  assert.deepEqual(site.pages[0].children[1].props.showWhen, { name: 'expert', op: '==', value: true });
  assert.deepEqual(site.pages[0].events.map((e) => e.actions), [[{ type: 'siteValue', name: 'found', op: '+=', value: 1 }, { type: 'siteValue', name: 'expert', op: '=', value: true }], [{ type: 'resetSite' }]]);
  assert.equal(siteText(site), TEXT);
});

test('Save, Open and a share link keep them, and the site’s own key', async () => {
  const site = read(TEXT); assert.ok(site.valuesKey);
  for (const again of [readSaved(new TextEncoder().encode(saveText(site))), await decodeSite(await encodeSite(site))]) {
    assert.deepEqual(again.values, site.values); assert.equal(again.valuesKey, site.valuesKey);
    assert.equal(siteText(again), TEXT); assert.equal(page(again), page(site));
  }
  assert.equal(read(TEXT.replace('found = 0', 'found = 1'), { base: site }).valuesKey, site.valuesKey, 'editing the text keeps the key, so visitors keep their values');
  assert.notEqual(read(TEXT).valuesKey, site.valuesKey, 'two sites have different keys');
});

test('the page: hidden parts are marked, words are filled in, and only pages that need the script load it', () => {
  const site = read(TEXT), html = page(site), names = siteFiles(site).map((f) => f.name);
  assert.match(html, /<section data-show-when="Site\.expert == true" class="text-section" id="notes">/);
  assert.match(html, /<button data-show-when="Site\.found &lt; 6" class="button"/);
  assert.match(html, /<strong><span data-site-value="found">0<\/span> of 6<\/strong>, <span data-site-value="team">Red &quot;A&quot; team<\/span>\. \{Site\.gone\}/);
  assert.match(html, /href="https:\/\/x\.test\/\{Site\.found\}"/, 'never inside a tag');
  assert.match(html, /<script src="js\/site-values\.js"><\/script>\n {2}<script src="js\/index\.js" defer>/, 'before the page is drawn, and before its events');
  assert.match(page(site, 1), /js\/site-values\.js/);
  assert.doesNotMatch(page(site, 2), /<script/);
  assert.ok(names.includes('js/site-values.js'));
  const clash = structuredClone(site); clash.pages[1].file = 'site-values.html';
  assert.ok(siteFiles(clash).some((f) => f.name === 'js/site-values-list.js'));
});

test('an app with a size hides with the box round it', () => {
  const site = fromStarter('revision'), app = site.pages[1].children.find((n) => n.type === 'app');
  app.props.showWhen = { name: 'spaceDone', op: '==', value: false };
  const html = page(site, 1);
  assert.match(html, /<div data-show-when="Site\.spaceDone == false" class="app-part/);
  assert.equal(html.match(/data-show-when="Site\.spaceDone == false"/g).length, 1);
});

test('a site with no values is written exactly as before', () => {
  for (const { id } of STARTERS.filter((s) => s.id !== 'revision')) {
    const site = fromStarter(id), files = siteFiles(site);
    assert.ok(!('values' in packed(site)), id);
    assert.doesNotMatch(files.map((f) => String(f.text)).join('\n'), /data-show-when|data-site-value|siteValues\b.*=|startSiteValues/, id);
  }
  const old = { ...packed(newProject()), version: 20 }; assert.equal(readProject(old).values, undefined);
});

test('what a line gets wrong is said on that line', () => {
  assert.ok(wrong('value expert = false', 'value my expert = false').length);
  assert.match(wrong('found = 0', 'found = lots')[0], /^6: A value starts as true, false, a number or words in quotes/);
  assert.match(wrong('value team', 'value found')[0], /^7: There’s already a value called found/);
  assert.match(wrong('@show when: Site.expert == true', '@show when: Site.expart == true')[0], /^13: There’s no site value called expart\. Did you mean expert\?/);
  assert.match(wrong('@show when: Site.expert == true', '@show when: Site.expert == 3')[0], /^13: expert starts as false, so it can’t be compared with 3/);
  assert.match(wrong('@show when: Site.expert == true', '@show when: expert')[0], /^13: Write what to check/);
  assert.match(wrong('Site.found += 1', 'Site.fond += 1')[0], /^20: There’s no site value called fond\. Did you mean found\?/);
  assert.match(wrong('Site.found += 1', 'Site.team += 1')[0], /Add needs a number, and team isn’t one/);
  assert.match(wrong('Site.expert = true', 'Site.expert = "yes"')[0], /expert is true or false, so it can’t become "yes"/);
  assert.match(wrong('Site.expert = true', 'Site.expert = found + 1')[0], /^21: I can’t read the value found \+ 1/);
});

test('renaming changes every place, and uses are listed by page', () => {
  const site = read(TEXT);
  assert.deepEqual(usesOf(site, 'found').map((u) => [u.page.name, u.how]), [['Home', 'in its words'], ['Home', 'Show when'], ['Explore', 'Show when'], ['Home', 'an event']]);
  renameValue(site, 'found', 'seen');
  assert.equal(siteText(site), TEXT.replaceAll('Site.found', 'Site.seen').replace('value found', 'value seen'));
  assert.equal(usesOf(site, 'found').length, 0);
});

test('a damaged file is tidied, and a value that’s gone hides nothing', () => {
  assert.deepEqual(readValues([{ name: 'a b', start: 1 }, { name: 'ok', start: { x: 1 } }, { name: 'ok', start: 1, keep: 'yes', other: 2 }, { name: 'ok', start: 2 }, null]), [{ name: 'ok', start: 1 }]);
  assert.equal(readShowWhen({ name: 'a', op: '===', value: 1 }), null);
  const site = read(TEXT), saved = packed(site); saved.values = saved.values.filter((v) => v.name !== 'expert'); saved.valuesKey = '</script><b>';
  const again = readProject(structuredClone(saved));
  assert.doesNotMatch(page(again), /Site\.expert/); assert.match(again.valuesKey, /^[\w-]+$/);
  assert.throws(() => siteFiles(again), /There’s no site value called expert/, 'but an event that changes it has to be fixed first');
});

test('a plain value is written and read the same', () => {
  for (const v of [true, false, 0, -2.5, 'red', '', 'say "hi" \\ there', '3']) assert.strictEqual(readPlain(written(v)), v);
  for (const v of ['yes', '1 2', '"a" b', 'x']) assert.equal(readPlain(v), undefined);
  assert.equal(readPlain('“red”'), 'red');
  assert.deepEqual(parseWhen(whenText({ name: 'a', op: '<=', value: 'x "y"' })), { name: 'a', op: '<=', value: 'x "y"' });
  assert.ok(!NAME.test('2nd') && !NAME.test('a-b') && NAME.test('frog2'));
});
