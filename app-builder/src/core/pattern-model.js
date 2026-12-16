// Pure JS runner for Pattern Trainer v1 exported heads (../trainer/EXPORT_FORMAT.md).
// No DOM, no TensorFlow.js: runs the small dense layers directly and verifies the ramp-v1 check.

function softmax(xs) {
  let max = -Infinity;
  for (let i = 0; i < xs.length; i++) if (xs[i] > max) max = xs[i];
  const exps = new Float64Array(xs.length);
  let sum = 0;
  for (let i = 0; i < xs.length; i++) { exps[i] = Math.exp(xs[i] - max); sum += exps[i]; }
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = sum ? exps[i] / sum : 0;
  return out;
}

export function runHeadRaw(head, input) {
  let x = Float64Array.from(input);
  for (const layer of head.layers || []) {
    const [inDim, outDim] = layer.kernel.shape;
    if (x.length !== inDim) throw new Error(`Model expected ${inDim} numbers, got ${x.length}.`);
    const k = layer.kernel.data;
    const b = layer.bias.data;
    const y = new Float64Array(outDim);
    for (let o = 0; o < outDim; o++) {
      let sum = b[o] || 0;
      for (let i = 0; i < inDim; i++) sum += x[i] * k[i * outDim + o];
      y[o] = layer.activation === 'relu' ? (sum > 0 ? sum : 0) : sum;
    }
    x = layer.activation === 'softmax' ? softmax(y) : y;
  }
  return Array.from(x);
}

export function validateHead(head) {
  if (!head || typeof head !== 'object') throw new Error('That file is not a Pattern Trainer model.');
  if (head.format !== 'pattern-trainer-head') throw new Error('This file is not a Pattern Trainer model (format must be "pattern-trainer-head").');
  if (head.version !== 1) throw new Error(`Unsupported Pattern Trainer model version (${head.version}).`);
  if (!Array.isArray(head.classes) || !head.classes.length) throw new Error('This model has no classes.');
  if (!Array.isArray(head.layers) || !head.layers.length) throw new Error('This model has no layers.');
  const dim = head.input?.embedding?.dim;
  if (!dim || head.layers[0].kernel?.shape?.[0] !== dim) throw new Error('Model input size does not match its first layer.');
  if (head.check?.input === 'ramp-v1' && Array.isArray(head.check.output)) {
    const ramp = Array.from({ length: dim }, (_, i) => ((i * 37) % 100) / 100);
    const got = runHeadRaw(head, ramp);
    for (let i = 0; i < head.check.output.length; i++) {
      if (Math.abs((got[i] || 0) - head.check.output[i]) > 1e-4) {
        throw new Error('Model self-check failed: the weights do not match the expected check output.');
      }
    }
  }
  return head;
}

export function runHead(head, embedding) {
  const probs = runHeadRaw(head, embedding);
  let best = 0;
  for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
  const scores = {};
  const probsOut = [];
  for (let i = 0; i < head.classes.length; i++) {
    const pct = Math.round((probs[i] || 0) * 100);
    scores[head.classes[i]] = pct;
    probsOut.push(pct);
  }
  return {
    label: head.classes[best] || '',
    confidence: Math.round((probs[best] || 0) * 100),
    scores,
    classes: [...head.classes],
    probs: probsOut,
  };
}
