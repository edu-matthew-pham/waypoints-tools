import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { add, newProject, packed, readProject, uid } from '../src/core/tree.js';
import { cssInUse, linesToText, pageHtml, pagesUsingUpload, siteCss, usedUploads } from '../src/core/generate.js';
import { createComponent } from '../src/core/components.js';
import { applyComponentLook } from '../src/core/component-looks.js';

const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });

test('Custom HTML block emits valid indented HTML inside .custom-html', async () => {
  const project = newProject();
  const page = project.pages[0];
  const block = add(page, null, 'html');
  assert.ok(block);
  assert.equal(block.type, 'html');

  const html = linesToText(pageHtml(page, project).lines);
  assert.match(html, /<!-- Custom HTML -->/);
  assert.match(html, /<div class="custom-html">/);
  assert.match(html, /<details>/);
  const report = await validator.validateString(html);
  assert.equal(report.valid, true, JSON.stringify(report.results));
});

test('Custom HTML block pulls in matching CSS rules and tracks uploaded images', () => {
  const project = newProject();
  project.uploads = [{ file: 'cat.jpg', data: 'media:12345678', type: 'image/jpeg', size: 100 }];
  const page = project.pages[0];
  const card = add(page, null, 'cards').children[0];
  const comp = createComponent(project, card, 'Badge box', uid);
  project.customCss = applyComponentLook(project, comp, 'surface', 'tinted');
  delete card.props.component; // only the Custom HTML block will reference .badge-box

  const block = add(page, null, 'html');
  block.props.html = '<div class="badge-box"><img src="images/cat.jpg" alt="Cat"><a class="button" href="index.html">Go</a></div>';

  const used = cssInUse(project);
  assert.equal(used.has('button'), true);
  assert.match(linesToText(siteCss(project)), /\.badge-box \{/);
  assert.deepEqual(usedUploads(project).map((u) => u.file), ['cat.jpg']);
  assert.equal(pagesUsingUpload(project, 'cat.jpg').length, 1);
});

test('readProject round-trips Custom HTML blocks and normalises line endings', () => {
  const project = newProject();
  const block = add(project.pages[0], null, 'html');
  block.props.html = '<table>\r\n  <tr><td>A</td></tr>\r\n</table>';

  const loaded = readProject(JSON.parse(JSON.stringify(packed(project))));
  const got = loaded.pages[0].children[0];
  assert.equal(got.type, 'html');
  assert.equal(got.props.html, '<table>\n  <tr><td>A</td></tr>\n</table>');
});
