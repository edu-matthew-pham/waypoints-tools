import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close } from './helpers.mjs';

after(close);

const APP = `# App Agent counter
- variable score = 0
# Screen Home
- Out: text "Score: 0"
- AddBtn: button "+5"
## AddBtn clicked
- score += 5
- Out.text = "Score: {score}"
`;

const call = (p, method, ...args) => p.evaluate(([m, a]) => window.AppBuilder.agent[m](...a), [method, args]);

test('agent API is opt-in and unavailable on locked/lesson/lower-level links', async () => {
  const p = await page();
  for (const query of ['', '?agent=1&lock=1', '?agent=1&level=2', '?agent=1&sample=tracker']) {
    await openApp(p, query);
    assert.equal(await p.evaluate(() => typeof window.AppBuilder?.agent), 'undefined', query);
  }
  await openApp(p, '?agent=1');
  assert.equal(await p.evaluate(() => window.AppBuilder.agent.version), 1);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('agent can validate, test, request reviewed changes and interact with real Run preview', async () => {
  const p = await page();
  await openApp(p, '?agent=1');
  const before = await call(p, 'getProject');
  assert.equal(before.ok, true);
  assert.equal((await call(p, 'validate', 'garbage')).ok, false);
  const bad = await call(p, 'validate', APP.replace('score += 5', 'Nonsense action'));
  assert.equal(bad.ok, false);
  assert.ok(bad.errors[0].line > 0);
  const headless = await call(p, 'test', { eventText: APP, actions: [{ op: 'click', target: 'AddBtn' }] });
  assert.equal(headless.ok, true, JSON.stringify(headless));
  assert.equal(headless.state.vars.score, 5);
  assert.equal(headless.state.objects.find((o) => o.name === 'Out').props.text, 'Score: 5');
  assert.equal((await call(p, 'getProject')).revision, before.revision);
  assert.equal((await call(p, 'getRuntimeState')).ok, false);

  const pending = await call(p, 'apply', APP, before.revision);
  assert.equal(pending.status, 'pending');
  assert.equal((await call(p, 'getProject')).revision, before.revision);
  await p.getByRole('button', { name: 'Reject', exact: true }).click();
  assert.equal((await call(p, 'getProposalStatus', pending.proposalId)).status, 'rejected');

  const accepted = await call(p, 'apply', APP, before.revision);
  await p.locator('dialog[open] [data-ab=agent-approve]').click(); // the open one: the rejected one leaves the page a moment after it closes
  await p.waitForFunction((id) => window.AppBuilder.agent.getProposalStatus(id).status === 'applied', accepted.proposalId);
  assert.equal(await p.inputValue('[data-ab=project-name]'), 'Agent counter');
  assert.equal((await call(p, 'apply', APP, before.revision)).ok, false);
  const started = await call(p, 'start', 'Home');
  assert.equal(started.state.vars.score, 0);
  const changed = await call(p, 'interact', { op: 'click', target: 'AddBtn' });
  assert.equal(changed.state.vars.score, 5);
  assert.equal((await call(p, 'getRuntimeState')).state.vars.score, 5);
  assert.equal((await call(p, 'interact', { op: 'click', target: 'DoesNotExist' })).ok, false);
  await call(p, 'stop');
  assert.equal((await call(p, 'getRuntimeState')).ok, false);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
