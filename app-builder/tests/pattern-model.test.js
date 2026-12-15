import test from 'node:test';
import assert from 'node:assert/strict';
import { validateHead, runHead, runHeadRaw } from '../src/core/pattern-model.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

function sampleHead() {
  // Tiny 4-dim -> 2-hidden (relu) -> 2-class (softmax) head matching Pattern Trainer v1 format
  const head = {
    format: 'pattern-trainer-head',
    version: 1,
    input: { type: 'image', preprocess: 'mediapipe-image-embedder-centre-crop-v1', embedding: { model: 'mobilenet_v2_embedder.tflite', dim: 4 } },
    classes: ['cat', 'dog'],
    layers: [
      { type: 'dense', activation: 'relu', kernel: { shape: [4, 2], data: [1, 0, 0, 1, 1, 0, 0, 1] }, bias: { shape: [2], data: [0, 0] } },
      { type: 'dense', activation: 'softmax', kernel: { shape: [2, 2], data: [2, -2, -2, 2] }, bias: { shape: [2], data: [0, 0] } },
    ],
  };
  const ramp = Array.from({ length: 4 }, (_, i) => ((i * 37) % 100) / 100);
  head.check = { input: 'ramp-v1', output: runHeadRaw(head, ramp) };
  return head;
}

test('Pattern Trainer head: validateHead passes ramp-v1 check and rejects corrupted weights', () => {
  const head = sampleHead();
  assert.equal(validateHead(head), head);

  const res = runHead(head, [1, 0, 1, 0]);
  assert.equal(res.label, 'cat');
  assert.ok(res.confidence > 95);
  assert.equal(res.scores.cat, res.confidence);

  const res2 = runHead(head, [0, 1, 0, 1]);
  assert.equal(res2.label, 'dog');

  const bad = structuredClone(head);
  bad.layers[1].bias.data[0] = 5;
  assert.throws(() => validateHead(bad), /self-check failed/);
});

test('Pattern Trainer extension: Event Text round-trips, Classify calls hook, Model predicts exposes Model.label/confidence/scores', () => {
  const src = `# App Classifier
- extension model
- variable answer = ""
- variable conf = 0
- variable catScore = 0

# Screen Main
- Go: button "Classify"

## Go clicked
- Classify Pictures.star

## Model predicts
- answer = Model.label
- conf = Model.confidence
- catScore = Model.scores.cat
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /- extension model/);
  assert.match(printed, /- Classify Pictures\.star/);
  assert.match(printed, /## Model predicts/);
  assert.deepEqual(readEventText(printed).errors, []);

  let classified = null;
  const head = sampleHead();
  r.project.model = head;
  const rt = new Runtime(r.project, {
    hooks: {
      classify: (model, pic) => {
        classified = { model, pic };
        rt.modelResult(runHead(model, [1, 0, 1, 0]));
      },
    },
  });
  rt.start();
  rt.click(rt.instancesOf('Go')[0].id);
  assert.equal(classified.pic, 'star');
  assert.equal(rt.getVar('answer'), 'cat');
  assert.ok(rt.getVar('conf') > 95);
  assert.equal(rt.getVar('catScore'), rt.getVar('conf'));
});
