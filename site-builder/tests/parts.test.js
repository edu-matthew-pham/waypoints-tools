import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { add, newProject, packed, readProject } from '../src/core/tree.js';
import { cssInUse, linesToText, pageHtml, siteCss } from '../src/core/generate.js';
import { whyNot } from '../src/core/types.js';

const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });

test('Text section, Gallery, Table, and Form emit valid semantic HTML and matching CSS', async () => {
  const project = newProject();
  const page = project.pages[0];
  add(page, null, 'section');
  add(page, null, 'gallery');
  add(page, null, 'table');
  add(page, null, 'form');

  const html = linesToText(pageHtml(page, project).lines);
  assert.match(html, /<section class="text-section">/);
  assert.match(html, /<div class="gallery">/);
  assert.match(html, /<table class="data-table">/);
  assert.match(html, /<form class="site-form" method="dialog" onsubmit="this\.lastElementChild\.hidden = false">/);
  const report = await validator.validateString(html);
  assert.equal(report.valid, true, JSON.stringify(report.results));

  const used = cssInUse(project);
  for (const name of ['text section', 'gallery', 'table', 'form', 'button']) {
    assert.equal(used.has(name), true, `expected CSS section ${name}`);
  }
  const css = linesToText(siteCss(project));
  assert.match(css, /\.text-section \{/);
  assert.match(css, /\.gallery \{/);
  assert.match(css, /\.data-table \{/);
  assert.match(css, /\.site-form \{/);
});

test('Gallery only accepts images', () => {
  assert.equal(whyNot('gallery', 'image'), '');
  assert.match(whyNot('gallery', 'paragraph'), /only holds images/i);
});

test('readProject round-trips Table and Form props and sanitises bad values', () => {
  const project = newProject();
  const page = project.pages[0];
  const tbl = add(page, null, 'table');
  tbl.props.headers = ['Name', 'Score'];
  tbl.props.rows = [['Ada', '10'], ['Grace', '12']];
  const frm = add(page, null, 'form');
  frm.props.fields = [{ label: 'Name', kind: 'text' }, { label: 'Notes', kind: 'long' }];
  frm.props.submit = 'Join club';

  const saved = JSON.parse(JSON.stringify(packed(project)));
  // Corrupt one form field kind and pad a short table row
  saved.pages[0].children[0].props.rows.push(['OnlyOne']);
  saved.pages[0].children[1].props.fields.push({ label: 'Weird', kind: 'script' });

  const loaded = readProject(saved);
  const [gotTbl, gotFrm] = loaded.pages[0].children;
  assert.deepEqual(gotTbl.props.headers, ['Name', 'Score']);
  assert.deepEqual(gotTbl.props.rows[2], ['OnlyOne', '']);
  assert.equal(gotFrm.props.submit, 'Join club');
  assert.equal(gotFrm.props.fields[2].kind, 'text');
});
