import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSiteText } from '../src/core/site-text-read.js';
import { readCombinedReply } from '../src/core/site-app-ai.js';
import { appAi } from '../src/app-ai-bundle.js';
const reply = name => readFileSync(new URL('../../tests/evals/site-css-ai/'+name+'-reply.txt', import.meta.url), 'utf8');
test('three fresh AI replies read without repair, including CSS with an app', () => {
  for (const name of ['css','vague']) {
    const r=readSiteText(reply(name)); assert.deepEqual(r.errors,[]); assert.ok(r.project);
    if (name==='css') assert.equal(r.cssReview.length,3);
  }
  const r=readCombinedReply(reply('combined'),{},appAi);
  assert.equal(r.makeMode,'both'); assert.deepEqual(r.app.problems,[]); assert.ok(r.site.cssReview.length);
});
