// Functional trial of fresh Event Text replies using the browser route in the optional prompt instructions.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close } from './helpers.mjs';

after(close);
const reply = (id) => readFileSync(new URL('../evals/replies/run4-codex-agent/' + id + '.md', import.meta.url), 'utf8');
const call = (p, method, ...args) => p.evaluate(([m, a]) => window.AppBuilder.agent[m](...a), [method, args]);
const click = (target) => ({ op: 'click', target });
const advance = (ms) => ({ op: 'advance', ms });

test('agent prompt browser route: exit ticket records a real row, updates count and opens Summary', async () => {
  const p = await page();
  await openApp(p, '?agent=1');
  const before = await call(p, 'getProject');
  const text = reply('exit-ticket');
  assert.equal((await call(p, 'validate', text)).ok, true);
  const result = await call(p, 'test', { eventText: text, actions: [
    { op: 'change', target: 'Confidence', value: 'Need help' },
    { op: 'type', target: 'CommentInput', value: 'More examples please' }, click('SaveBtn'),
  ] });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(result.state.vars.Responses, [{ confidence: 'Need help', comment: 'More examples please' }]);
  assert.equal(result.state.objects.find((o) => o.name === 'CountLabel').props.text, 'Responses: 1');
  assert.equal(result.state.objects.find((o) => o.name === 'Sections').props.value, 'Summary');
  assert.equal(result.state.objects.find((o) => o.name === 'CommentInput').props.text, '');
  assert.equal((await call(p, 'getProject')).revision, before.revision);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('agent prompt browser route: countdown pauses, resumes, stops at zero and resets', async () => {
  const p = await page();
  await openApp(p, '?agent=1');
  const text = reply('timer-synth');
  assert.equal((await call(p, 'validate', text)).ok, true);
  const run = async (actions) => {
    const result = await call(p, 'test', { eventText: text, actions });
    assert.equal(result.ok, true, JSON.stringify(result));
    return result.state;
  };
  const paused = await run([click('Start'), advance(2000), click('Pause'), advance(3000)]);
  assert.equal(paused.vars.seconds, 58);
  assert.equal(paused.vars.running, false);
  const resumed = await run([click('Start'), advance(2000), click('Pause'), advance(3000), click('Start'), advance(1000)]);
  assert.equal(resumed.vars.seconds, 57);
  const finished = await run([click('Start'), ...Array.from({ length: 6 }, () => advance(10000)), advance(3000)]);
  assert.equal(finished.vars.seconds, 0);
  assert.equal(finished.vars.running, false);
  assert.equal(finished.objects.find((o) => o.name === 'TimeText').props.text, '0 seconds');
  const reset = await run([click('Start'), advance(5000), click('Reset')]);
  assert.equal(reset.vars.seconds, 60);
  assert.equal(reset.vars.running, false);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
