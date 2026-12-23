import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, readProject, packed, addAt, setProp } from '../src/core/tree.js';
import { siteFiles } from '../src/core/generate.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { siteText } from '../src/core/site-text.js';
import { holds } from '../src/core/types.js';

test('Show more has only simple children and exports native HTML, with a non-empty plain label', () => {
  const p = newProject(), page = p.pages[0], hint = addAt(page, 'details', null, 0);
  assert.deepEqual(holds('details'), ['paragraph','image','list','link']);
  setProp(page, hint.id, 'label', 'Hint <1> & *plain*');
  assert.ok(setProp(page, hint.id, 'label', ' '));
  addAt(page,'image',hint.id,1);
  addAt(page,'list',hint.id,2);
  addAt(page,'link',hint.id,3);
  const html = () => siteFiles(p)[0].text;
  assert.match(html(), /<details>\s*<summary>Hint &lt;1&gt; &amp; \*plain\*<\/summary>\s*<p>/);
  assert.doesNotMatch(html(), /<script|aria-expanded|<details open/);
  setProp(page,hint.id,'open','yes');
  assert.match(html(), /<details open>/);
  assert.deepEqual(siteFiles(readProject(packed(p))),siteFiles(p));
  const bad=packed(p); bad.pages[0].children[0].props.label='';
  assert.equal(readProject(bad).pages[0].children[0].props.label,'Need a hint?');
});

test('text form round trips and rejects missing labels, unsupported children and nested disclosures', () => {
  const header='# Site Hints\n# Page Home\n';
  const text=header+'- Show more, open: Need a hint?\n  - Paragraph: Double the teams.\n  - List\n    - First step\n  - Image river: A river\n  - Link to https://example.com: More\n- Show more: Another?\n  - Paragraph: Yes';
  const r=readSiteText(text); assert.deepEqual(r.errors,[]);
  assert.deepEqual(siteFiles(readSiteText(siteText(r.project)).project),siteFiles(r.project));
  for(const line of ['- Show more:', '- Show more: Hint\n  - Button to https://example.com: More','- Show more: Hint\n  - Show more: Nested']) {
    const r=readSiteText(header+line); assert.equal(r.project,null); assert.ok(r.errors[0].line >= 3);
  }
});
