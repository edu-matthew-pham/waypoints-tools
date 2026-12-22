// The templates
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { brokenLinks } from '../src/core/pages.js';
import { readSaved, saveText } from '../src/core/file.js';
import { siteFiles } from '../src/core/generate.js';


test('every template is a whole, valid site: no broken links, and it saves and opens the same', async () => {
  const check = new HtmlValidate({ extends: ['html-validate:standard'], rules: { 'no-trailing-whitespace': 'off', 'long-title': 'off' } });
  assert.deepEqual(STARTERS.map((s) => [s.id, s.pages]), [['app-launch', 1], ['club', 1], ['school-event', 1], ['portfolio', 5], ['topic-explainer', 1], ['small-business', 3]]);
  for (const { id } of STARTERS) {
    const p = fromStarter(id), text = saveText(p);
    assert.deepEqual(brokenLinks(p), [], id); assert.equal(saveText(readSaved(new TextEncoder().encode(text))), text);
    for (const f of siteFiles(p).filter((x) => x.name.endsWith('.html'))) { const r = await check.validateString(f.text); assert.ok(r.valid, id + ' ' + f.name + ' ' + JSON.stringify(r.results[0]?.messages.map((m) => m.message))); }
  }
});
