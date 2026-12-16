// Generates templates/shapes-model.json: a tiny (~35 KB) pre-trained Pattern Trainer v1 head
// for drawn Circle / Square / Triangle shapes, using the exact MediaPipe MobileNetV2 embedder
// recipe in ../trainer/EXPORT_FORMAT.md. Run: node tools/train-shapes-model.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHeadRaw, validateHead } from '../src/core/pattern-model.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = join(HERE, '..');
const REPO_ROOT = join(APP_ROOT, '..');
const OUT_FILE = join(APP_ROOT, 'templates', 'shapes-model.json');
const BASE = 'http://127.0.0.1:8124/';

const MIME = {
  html: 'text/html',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  wasm: 'application/wasm',
  tflite: 'application/octet-stream',
};

const HARNESS = `<!doctype html>
<html><body><canvas id="c" width="280" height="280"></canvas>
<script type="module">
import { FilesetResolver, ImageEmbedder } from '/trainer/vendor/mediapipe/vision_bundle.mjs';

const files = await FilesetResolver.forVisionTasks('/trainer/vendor/mediapipe/wasm');
const embedder = await ImageEmbedder.createFromOptions(files, {
  baseOptions: { modelAssetPath: '/trainer/models/mobilenet_v2_embedder.tflite', delegate: 'CPU' },
  runningMode: 'IMAGE',
});

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawPolygon(ctx, pts, rand, jitter) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / steps;
      const px = x0 + (x1 - x0) * t + (rand() - 0.5) * jitter;
      const py = y0 + (y1 - y0) * t + (rand() - 0.5) * jitter;
      if (i === 0 && s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

const COLORS = ['#111111', '#222222', '#1d2430', '#2f6fdd', '#d33a2c'];

function drawSample(cls, idx) {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  const rand = mulberry32((cls.charCodeAt(0) * 1009 + idx * 97 + 13) >>> 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = COLORS[Math.floor(rand() * COLORS.length)];
  ctx.lineWidth = 3 + rand() * 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = 140 + (rand() - 0.5) * 34;
  const cy = 140 + (rand() - 0.5) * 34;
  const r = 52 + rand() * 52;
  const jitter = 1.5 + rand() * 2.5;

  if (cls === 'Circle') {
    const rx = r * (0.86 + rand() * 0.28);
    const ry = r * (0.86 + rand() * 0.28);
    const start = rand() * Math.PI * 2;
    const sweep = Math.PI * 2 * (0.94 + rand() * 0.14);
    const steps = 42;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = start + (sweep * i) / steps;
      const px = cx + Math.cos(a) * rx + (rand() - 0.5) * jitter;
      const py = cy + Math.sin(a) * ry + (rand() - 0.5) * jitter;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (cls === 'Square') {
    const hw = r * (0.84 + rand() * 0.26);
    const hh = r * (0.84 + rand() * 0.26);
    const rot = (rand() - 0.5) * 0.45;
    const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [
      cx + x * Math.cos(rot) - y * Math.sin(rot),
      cy + x * Math.sin(rot) + y * Math.cos(rot),
    ]);
    drawPolygon(ctx, corners, rand, jitter);
  } else {
    const baseRot = rand() * Math.PI * 2;
    const pts = [0, 1, 2].map((k) => {
      const a = baseRot + (k * Math.PI * 2) / 3 + (rand() - 0.5) * 0.28;
      const rad = r * (0.92 + rand() * 0.24);
      return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
    });
    drawPolygon(ctx, pts, rand, jitter);
  }
  return Array.from(embedder.embed(c).embeddings[0].floatEmbedding);
}

window.extractAll = (classes, perClass) => {
  const out = [];
  for (let ci = 0; ci < classes.length; ci++) {
    for (let i = 0; i < perClass; i++) {
      out.push({ ci, x: drawSample(classes[ci], i) });
    }
  }
  return out;
};
window.__ready = true;
</script></body></html>`;

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > max) max = logits[i];
  const exps = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) { exps[i] = Math.exp(logits[i] - max); sum += exps[i]; }
  for (let i = 0; i < logits.length; i++) exps[i] /= sum;
  return exps;
}

function trainLinearHead(samples, numClasses, dim) {
  // Deterministic split: every 5th example per class goes to validation
  const train = [], val = [];
  samples.forEach((s, idx) => ((idx % 5 === 4 ? val : train).push(s)));

  const W = new Float64Array(dim * numClasses);
  const b = new Float64Array(numClasses);
  const mW = new Float64Array(dim * numClasses);
  const vW = new Float64Array(dim * numClasses);
  const mb = new Float64Array(numClasses);
  const vb = new Float64Array(numClasses);

  const lr = 0.015;
  const l2 = 1e-4;
  const epochs = 220;
  const beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
  let step = 0;

  for (let ep = 0; ep < epochs; ep++) {
    step++;
    const gW = new Float64Array(dim * numClasses);
    const gb = new Float64Array(numClasses);
    for (const s of train) {
      const logits = new Float64Array(numClasses);
      for (let c = 0; c < numClasses; c++) {
        let sum = b[c];
        for (let i = 0; i < dim; i++) sum += s.x[i] * W[i * numClasses + c];
        logits[c] = sum;
      }
      const p = softmax(logits);
      for (let c = 0; c < numClasses; c++) {
        const err = p[c] - (c === s.ci ? 1 : 0);
        gb[c] += err;
        for (let i = 0; i < dim; i++) gW[i * numClasses + c] += err * s.x[i];
      }
    }
    const invN = 1 / train.length;
    const bc1 = 1 - Math.pow(beta1, step);
    const bc2 = 1 - Math.pow(beta2, step);
    for (let idx = 0; idx < W.length; idx++) {
      const g = gW[idx] * invN + l2 * W[idx];
      mW[idx] = beta1 * mW[idx] + (1 - beta1) * g;
      vW[idx] = beta2 * vW[idx] + (1 - beta2) * g * g;
      W[idx] -= lr * (mW[idx] / bc1) / (Math.sqrt(vW[idx] / bc2) + eps);
    }
    for (let c = 0; c < numClasses; c++) {
      const g = gb[c] * invN;
      mb[c] = beta1 * mb[c] + (1 - beta1) * g;
      vb[c] = beta2 * vb[c] + (1 - beta2) * g * g;
      b[c] -= lr * (mb[c] / bc1) / (Math.sqrt(vb[c] / bc2) + eps);
    }
  }

  const accuracy = (set) => {
    let ok = 0;
    for (const s of set) {
      const logits = new Float64Array(numClasses);
      for (let c = 0; c < numClasses; c++) {
        let sum = b[c];
        for (let i = 0; i < dim; i++) sum += s.x[i] * W[i * numClasses + c];
        logits[c] = sum;
      }
      let best = 0;
      for (let c = 1; c < numClasses; c++) if (logits[c] > logits[best]) best = c;
      if (best === s.ci) ok++;
    }
    return ok / set.length;
  };

  return { W, b, trainAcc: accuracy(train), valAcc: accuracy(val), trainCount: train.length, valCount: val.length };
}

const classes = ['Circle', 'Square', 'Triangle'];
const perClass = 40;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
let samples;
try {
  const ctx = await browser.newContext();
  await ctx.route(BASE + '**', (r) => {
    const path = new URL(r.request().url()).pathname.slice(1);
    if (path === 'harness.html') return r.fulfill({ contentType: 'text/html', body: HARNESS });
    const file = join(REPO_ROOT, path);
    if (!existsSync(file) || statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: readFileSync(file), contentType: MIME[path.split('.').pop()] || 'application/octet-stream' });
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.error('Page error:', e); });
  await p.goto(BASE + 'harness.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  samples = await p.evaluate(({ classes, perClass }) => window.extractAll(classes, perClass), { classes, perClass });
} finally {
  await browser.close();
}

const dim = samples[0].x.length;
const { W, b, trainAcc, valAcc, trainCount, valCount } = trainLinearHead(samples, classes.length, dim);
const round = (v) => Number(v.toPrecision(6));

const head = {
  format: 'pattern-trainer-head',
  version: 1,
  created: new Date().toISOString(),
  app: 'waypoints-app-builder-template-trainer 1.0',
  input: {
    type: 'image',
    preprocess: 'mediapipe-image-embedder-centre-crop-v1',
    embedding: { model: 'mobilenet_v2_embedder.tflite', dim },
  },
  classes,
  layers: [
    {
      type: 'dense',
      activation: 'softmax',
      kernel: { shape: [dim, classes.length], data: Array.from(W, round) },
      bias: { shape: [classes.length], data: Array.from(b, round) },
    },
  ],
};

const ramp = Array.from({ length: dim }, (_, i) => ((i * 37) % 100) / 100);
head.check = { input: 'ramp-v1', output: runHeadRaw(head, ramp).map(round) };
head.training = { examples_per_class: classes.map(() => perClass), epochs: 220, train_accuracy: round(trainAcc), val_accuracy: round(valAcc) };

validateHead(head);
mkdirSync(dirname(OUT_FILE), { recursive: true });
const json = JSON.stringify(head);
writeFileSync(OUT_FILE, json);
console.log(`Wrote ${OUT_FILE} (${(json.length / 1024).toFixed(1)} KB) — train=${(trainAcc * 100).toFixed(1)}% (${trainCount}), val=${(valAcc * 100).toFixed(1)}% (${valCount})`);
