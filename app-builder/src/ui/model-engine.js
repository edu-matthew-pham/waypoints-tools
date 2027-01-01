// Browser runner for the Pattern Trainer (model) extension.
// Lazily imports MediaPipe from ../trainer/ only when an app actually classifies a picture.
import { runHead, validateHead } from '../core/pattern-model.js';

let trainerBase = '../trainer';
let visionMod = null;
let imageEmbedder = null;
let poseLandmarker = null;

function centreSquare(source) {
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  const s = Math.min(w, h);
  if (!s || s > 4096) throw new Error('Picture size is not valid for classification.');
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, s, s);
  g.drawImage(source, Math.floor((w - s) / 2), Math.floor((h - s) / 2), s, s, 0, 0, s, s);
  return c;
}

function loadImage(src) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('Could not load the picture to classify.'));
    img.src = src;
  });
}

async function getVision() {
  if (!visionMod) visionMod = await import(/* @vite-ignore */ `${trainerBase}/vendor/mediapipe/vision_bundle.mjs`);
  return visionMod;
}

async function getEmbedder() {
  if (imageEmbedder) return imageEmbedder;
  const { FilesetResolver, ImageEmbedder } = await getVision();
  const files = await FilesetResolver.forVisionTasks(`${trainerBase}/vendor/mediapipe/wasm`);
  imageEmbedder = await ImageEmbedder.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${trainerBase}/models/mobilenet_v2_embedder.tflite`, delegate: 'CPU' },
    runningMode: 'IMAGE',
  });
  return imageEmbedder;
}

async function getPose() {
  if (poseLandmarker) return poseLandmarker;
  const { FilesetResolver, PoseLandmarker } = await getVision();
  const files = await FilesetResolver.forVisionTasks(`${trainerBase}/vendor/mediapipe/wasm`);
  poseLandmarker = await PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${trainerBase}/models/pose_landmarker_lite.task`, delegate: 'CPU' },
    runningMode: 'IMAGE',
    numPoses: 1,
  });
  return poseLandmarker;
}

function poseEmbedding(landmarks) {
  if (!landmarks || landmarks.length < 33) return null;
  const hx = (landmarks[23].x + landmarks[24].x) / 2;
  const hy = (landmarks[23].y + landmarks[24].y) / 2;
  const sx = (landmarks[11].x + landmarks[12].x) / 2;
  const sy = (landmarks[11].y + landmarks[12].y) / 2;
  const torso = Math.hypot(sx - hx, sy - hy);
  const scale = torso > 1e-6 ? torso : 1;
  const out = new Float32Array(66);
  for (let i = 0; i < 33; i++) {
    out[i * 2] = (landmarks[i].x - hx) / scale;
    out[i * 2 + 1] = (landmarks[i].y - hy) / scale;
  }
  return out;
}

export function createModelEngine({ resolvePicture, onResult, onError, trainerBase: base } = {}) {
  if (base) trainerBase = String(base).replace(/\/+$/, '');
  return {
    async classify(model, pictureValue) {
      try {
        if (!model) throw new Error('No Pattern Trainer model is loaded yet. Upload a .json model in the left sidebar.');
        validateHead(model);
        const type = model.input?.type;
        if (type !== 'image' && type !== 'pose') {
          throw new Error(`Pattern Trainer ${type || 'unknown'} models are not yet supported in Classify picture (use an image or pose model).`);
        }
        const src = resolvePicture ? await resolvePicture(pictureValue) : pictureValue;
        if (!src) throw new Error('There is no picture to classify yet.');
        const img = await loadImage(src);
        const sq = centreSquare(img);
        let emb;
        if (type === 'image') {
          const embRunner = await getEmbedder();
          emb = embRunner.embed(sq).embeddings?.[0]?.floatEmbedding;
        } else {
          const poseRunner = await getPose();
          const res = poseRunner.detect(sq);
          emb = poseEmbedding(res.landmarks?.[0]);
          if (!emb) { onResult({ label: '', confidence: 0, scores: {} }); return; }
        }
        if (!emb) throw new Error('Could not extract features from that picture.');
        onResult(runHead(model, emb));
      } catch (e) {
        onError?.(e?.message || String(e));
      }
    },
  };
}
