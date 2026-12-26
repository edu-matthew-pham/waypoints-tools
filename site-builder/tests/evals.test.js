// The saved AI replies in evals/replies still read with no errors, each with its page events.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASES, gradeReply } from './evals/run.mjs';

for (const c of CASES) {
  test('saved AI reply reads: ' + c.id, () => {
    const r = gradeReply(c, fs.readFileSync(new URL('evals/replies/' + c.id + '.md', import.meta.url), 'utf8'));
    assert.deepEqual(r.errors, []);
    assert.ok(r.events > 0);
  });
}
