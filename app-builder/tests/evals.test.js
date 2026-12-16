// Guards the prompt-eval grader (tests/evals/run.mjs) with the replies saved from the §17 runs. No AI is called.
// It checks the grader and the parser, not the prompt: a different prompt gets new replies from a model, via
// `node tests/evals/run.mjs prompts` and `grade`.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, promptFor, gradeFolder } from './evals/run.mjs';

const REPLIES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'evals/replies');
const byId = (rs) => Object.fromEntries(rs.map((r) => [r.id, r]));

test('every eval case builds a prompt that carries its goal and the Event Text reference', () => {
  assert.equal(CASES.length, 5);
  for (const c of CASES) {
    const p = promptFor(c);
    assert.ok(p.includes(c.goal), c.id);
    assert.match(p, /App Builder Event Text syntax/);
    assert.equal(/Do NOT use `embed`/.test(p), !c.allowEmbed, `${c.id}: Embed rule follows allowEmbed`);
  }
});

test('saved replies: run 1 flash passes all five, as first recorded', () => {
  const rs = gradeFolder(path.join(REPLIES, 'run1-flash'));
  assert.equal(rs.length, 5);
  for (const r of rs) assert.ok(r.ok, `${r.id}: ${JSON.stringify([...r.errors, ...r.runtimeErrors])}`);
  assert.equal(byId(rs)['pendulum-embed'].embeds, 1);
});

test('saved replies: slips are reported with line numbers, not passed over', () => {
  const lite = byId(gradeFolder(path.join(REPLIES, 'run1-flash_lite')));
  assert.equal(lite['flashcards'].ok, false);
  assert.ok(lite['flashcards'].errors.some((e) => /DeckTable\.shows/.test(e.text) && e.line > 0));
  assert.equal(lite['water-tracker'].ok, false);
  assert.equal(lite['pendulum-embed'].ok, false);
  assert.equal(lite['exit-ticket'].ok, true);
});

test('saved replies: run 2 (after the prompt fixes) keeps its recorded results', () => {
  const lite = byId(gradeFolder(path.join(REPLIES, 'run2-flash_lite')));
  assert.equal(lite['water-tracker'].ok, true);
  assert.equal(lite['timer-synth'].ok, true);
  assert.equal(lite['flashcards'].ok, false); // a stray "- " before ### Else
  assert.equal(lite['pendulum-embed'].ok, false); // sends: and listens: swapped
  assert.equal(byId(gradeFolder(path.join(REPLIES, 'run2-flash')))['timer-synth'].ok, true);
});
