import test from 'node:test';
import assert from 'node:assert/strict';
import { createAgentApi } from '../src/agent-api.js';
import { readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';

const APP = `# App Counter
- variable score = 0
# Screen Home
- Out: text "Score: 0"
- AddBtn: button "+5"
## AddBtn clicked
- score += 5
- Out.text = "Score: {score}"
`;
function fixture() {
  let project = readEventText(APP).project, allowed = true, proposal, runner;
  const api = createAgentApi({
    getProject: () => project, allowed: () => allowed,
    review: (p) => { proposal = p; },
    applyProject: async (p, guard) => { if (!guard()) throw new Error('stale'); project = p; },
    start: (id) => { const rt = new Runtime(project); rt.start(id); runner = { rt, draw() {} }; },
    stop: () => { runner = null; }, getRunner: () => runner,
  });
  return { api, proposal: () => proposal, project: () => project,
    change: () => { project.name = 'Changed by human'; }, lock: () => { allowed = false; } };
}

test('API validates and simulates without mutating the current project', () => {
  const { api } = fixture();
  const before = api.getProject();
  assert.equal(api.validate(APP).ok, true);
  assert.equal(api.validate('').ok, false);
  assert.ok(api.validate(APP.replace('score += 5', 'Unknown action')).errors[0].line > 0);
  const report = api.test({ actions: [{ op: 'click', target: 'AddBtn' }] });
  assert.equal(report.ok, true, JSON.stringify(report));
  assert.equal(report.state.vars.score, 5);
  assert.equal(api.getProject().revision, before.revision);
  assert.equal(api.test({ actions: [{ op: 'click', target: 'Missing' }] }).ok, false);
  assert.equal(api.getRuntimeState().ok, false);
});

test('apply requires review and rejects stale edits; acceptance uses normal project loader', async () => {
  const f = fixture(), { api } = f;
  const before = api.getProject();
  const proposed = api.apply(APP.replace('Counter', 'New'), before.revision);
  assert.equal(proposed.status, 'pending');
  assert.equal(f.project().name, 'Counter');
  f.proposal().reject();
  assert.equal(api.getProposalStatus(proposed.proposalId).status, 'rejected');
  const next = api.apply(APP.replace('Counter', 'New'), before.revision);
  f.change();
  await f.proposal().approve();
  assert.equal(api.getProposalStatus(next.proposalId).status, 'failed');
  assert.equal(f.project().name, 'Changed by human');
  assert.equal(api.apply(APP, before.revision).ok, false);
  const ok = api.apply(APP, api.getProject().revision);
  await f.proposal().approve();
  assert.equal(api.getProposalStatus(ok.proposalId).status, 'applied');
  assert.equal(f.project().name, 'Counter');
  f.lock();
  assert.equal(api.getProject().ok, false);
});

test('preserves named media and refuses missing uploads', async () => {
  const f = fixture(), { api } = f;
  f.project().assets = [{ name: 'dog', data: 'data:image/png;base64,AAAA' }];
  const current = api.getProject();
  assert.match(current.eventText, /uploaded picture dog/);
  assert.equal(api.validate(current.eventText.replace('uploaded picture dog', 'uploaded picture missing')).ok, false);
  const pending = api.apply(current.eventText, current.revision);
  await f.proposal().approve();
  assert.equal(api.getProposalStatus(pending.proposalId).status, 'applied');
  assert.equal(f.project().assets[0].data, 'data:image/png;base64,AAAA');
});

test('live runtime inputs and inspection, not direct state changes', () => {
  const { api } = fixture();
  assert.equal(api.start().state.vars.score, 0);
  const state = api.interact({ op: 'click', target: 'AddBtn' }).state;
  assert.equal(state.vars.score, 5);
  state.vars.score = 999;
  assert.equal(api.getRuntimeState().state.vars.score, 5);
  assert.equal(api.interact({ op: 'advance', ms: 10 }).ok, false);
  assert.equal(api.stop().ok, true);
  assert.equal(api.getRuntimeState().ok, false);
});
