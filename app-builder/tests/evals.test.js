// Guards the prompt-eval grader (tests/evals/run.mjs) with the replies saved from the §17 runs. No AI is called.
// It checks the grader and the parser, not the prompt: a different prompt gets new replies from a model, via
// `node tests/evals/run.mjs prompts` and `grade`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, promptFor, gradeFolder, gradeReply } from './evals/run.mjs';

const REPLIES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'evals/replies');
const byId = (rs) => Object.fromEntries(rs.map((r) => [r.id, r]));

test('every eval case builds a prompt that carries its goal and the Event Text reference', () => {
  assert.equal(CASES.length, 10);
  for (const c of CASES) {
    const p = promptFor(c, { agentTesting: false });
    assert.ok(p.includes(c.goal), c.id);
    assert.match(p, /App Builder Event Text syntax/);
    assert.match(p, /standalone `\/\/ comment`/);
    assert.doesNotMatch(p, /checker\.mjs/, c.id);
    const agentPrompt = promptFor(c);
    assert.match(agentPrompt, /checker\.mjs/);
    assert.match(agentPrompt, /agent=1/);
    assert.ok(agentPrompt.includes(c.goal), c.id);
    assert.equal(/Do NOT use `embed`/.test(p), !c.allowEmbed, `${c.id}: Embed rule follows allowEmbed`);
  }
});

test('saved replies: run 1 flash passes all five, as first recorded', () => {
  const rs = gradeFolder(path.join(REPLIES, 'run1-flash'));
  assert.equal(rs.length, 5);
  for (const r of rs) assert.ok(r.ok, `${r.id}: ${JSON.stringify([...r.errors, ...r.runtimeErrors])}`);
  assert.equal(byId(rs)['pendulum-embed'].embeds, 1);
  assert.deepEqual(byId(rs)['pendulum-embed'].missingOpeningComments, ['Screen Home']);
});

test('opening comment coverage is per active screen or function and advisory', () => {
  const result = gradeReply([
    '# App Counter',
    '- variable Total = 0',
    '# Function Save()',
    '- Total += 1',
    '// This note is too late to count as an opening.',
    '# Screen Home',
    '// Show the saved count when the app opens.',
    '## Screen starts',
    '- Total = 0',
    '# Screen Help',
    '# Screen Summary',
    '## Screen starts',
    '- Total += 1',
  ].join('\n'));
  assert.equal(result.ok, true);
  assert.equal(result.hasComments, true);
  assert.equal(result.sheetsWithEvents, 3);
  assert.deepEqual(result.missingOpeningComments, ['Screen Summary', 'Function Save']);
});

test('the saved Codex trial includes openings for both screens and functions', () => {
  const replies = gradeFolder(path.join(REPLIES, 'run3-codex'));
  assert.equal(replies.length, 6); // the cases there were then
  assert.equal(replies.reduce((total, r) => total + r.sheetsWithEvents, 0), 8);
  for (const reply of replies) {
    assert.equal(reply.ok, true, reply.id);
    assert.deepEqual(reply.missingOpeningComments, [], reply.id);
  }
});

test('saved replies: slips are reported with line numbers, not passed over', () => {
  const lite = byId(gradeFolder(path.join(REPLIES, 'run1-flash_lite'), { strict: true }));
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

test('fresh agent-testing trial replies parse and run without errors', () => {
  const replies = gradeFolder(path.join(REPLIES, 'run4-codex-agent'));
  assert.equal(replies.length, 3);
  for (const reply of replies) assert.equal(reply.ok, true, reply.id);
});

// Two apps from ChatGPT's quick model (23 Dec 2026, a prompt that asked for a site and its app together). Reading them isn't
// enough: the repaired tool finder reads with no mistakes, but adds a whole row to a list of names.
test('saved replies: ChatGPT, with the app picked out of a reply that also has a site, and the error saying what to do', () => {
  const first = byId(gradeFolder(path.join(REPLIES, 'run5-chatgpt'), { strict: true }));
  assert.deepEqual(first['tool-finder'].errors.map((e) => e.line), [29, 36, 38, 40]);
  for (const e of first['tool-finder'].errors) assert.match(e.message, /can't change while the app runs.*use Filter ToolCards by "column" == value/);
  assert.deepEqual(first.sponsorship.errors.map((e) => e.line), [56]);
  assert.match(first.sponsorship.errors[0].message, /Write this as #### For each row in Sponsors, without the -/);
  const repair = byId(gradeFolder(path.join(REPLIES, 'run5-chatgpt-repair'), { strict: true }))['tool-finder'];
  assert.deepEqual(repair.errors, []); assert.equal(repair.ok, false); assert.match(repair.runtimeErrors[0], /BorrowItems shows a whole row, "Hammer, Home repairs"/);
});

test('saved replies: ChatGPT with the new prompt reads first time, and what still stops it being usable is found', () => {
  for (const run of ['run6-chatgpt', 'run6-chatgpt-repair']) {
    const r = byId(gradeFolder(path.join(REPLIES, run))).sponsorship;
    assert.deepEqual(r.errors, [], run); assert.equal(r.ok, false, run);
    assert.match(r.runtimeErrors[0], /^This Else is empty/); assert.ok(r.runtimeErrors.some((m) => /^Nav is too short for what's in it, on its Fundraising Summary tab: .*needs 596, so give it height: 432 .*and scroll: yes/.test(m)), run);
  }
});

test('saved replies: Haiku with the 2.9.1 prompt gets four ideas right first time', () => {
  const replies = gradeFolder(path.join(REPLIES, 'run7-haiku')); assert.equal(replies.length, 4);
  for (const r of replies) assert.equal(r.ok, true, `${r.id}: ${JSON.stringify([...r.errors, ...r.runtimeErrors])}`);
});

test('saved replies: ChatGPT’s book swap stops before its last function, and picks a row from a filtered list by the wrong position', () => {
  const reply = readFileSync(path.join(REPLIES, 'run8-chatgpt/book-swap.md'), 'utf8'), r = gradeReply(reply);
  assert.equal(r.errors.length, 4); for (const e of r.errors) assert.match(e.message, /no function called "UpdateStats"/);
  const whole = gradeReply(reply.replace(/\n```\s*$/, '\n\n# Function UpdateStats()\n\n- FreeLabel.text = "{count(Books)}"\n```\n'));
  assert.deepEqual(whole.errors, []); assert.match(whole.runtimeErrors[0], /BookCards is filtered.*indexOf\(Books, BookCards\.clickedItem\)/); assert.ok(whole.runtimeErrors.some((m) => /part of a word in SearchIn.*use contains/.test(m)));
});

test('saved replies: an If or a loop written as an action, and a note written as a heading, say what to write', () => {
  const again = byId(gradeFolder(path.join(REPLIES, 'run8-chatgpt-again'), { strict: true }))['book-swap'].errors, next = byId(gradeFolder(path.join(REPLIES, 'run9-chatgpt'), { strict: true }))['book-swap'].errors;
  assert.deepEqual(again.map((e) => e.line), [97, 142]); assert.match(again[0].message, /^Write this as ##### Books\[SelectedBook\]\.available == true, with no If/);
  assert.deepEqual(next.map((e) => e.line), [57, 101, 103]); assert.match(next[0].message, /start it with \/\/ in place of ##/);
});

test('agent prompt Node route: the bundled checker verifies points and reset', () => {
  const checker = fileURLToPath(new URL('../checker.mjs', import.meta.url));
  const reply = path.join(REPLIES, 'run4-codex-agent', 'score-functions.md');
  const run = (...args) => JSON.parse(execFileSync(process.execPath, [checker, reply, ...args, '--json'], { encoding: 'utf8' }));
  const added = run('--click', 'OneBtn', '--click', 'FiveBtn');
  assert.equal(added.ok, true);
  assert.equal(added.variables.points, 6);
  assert.equal(added.texts.Display, '6 points');
  const reset = run('--click', 'FiveBtn', '--click', 'ResetBtn');
  assert.equal(reset.ok, true);
  assert.equal(reset.variables.points, 0);
  assert.equal(reset.texts.Display, '0 points');
});

test('saved replies: with every extension on offer, Haiku used one only for the idea that needed a chart', () => {
  const rs = byId(gradeFolder(path.join(REPLIES, 'run11-haiku'))); assert.equal(Object.keys(rs).length, 5);
  for (const [id, r] of Object.entries(rs)) { assert.ok(r.ok, id); const should = CASES.find((c) => c.id === id).extensions; assert.deepEqual([r.extensions, r.named], [should, should], id); }
});
