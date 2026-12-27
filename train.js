// node train.js --mode full --out weights.json
import fs from 'node:fs';
import { featurize } from './features.js';
import { DIM } from './hash.js';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const MODE = arg('mode', 'full');
const OUT = arg('out', 'weights.json');
const EPOCHS = Number(arg('epochs', '14'));
const LR = Number(arg('lr', '0.55'));
const L2 = Number(arg('l2', '2e-6'));

const read = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

function load(split) {
  const docs = read(`${split}.jsonl`);
  return docs.map((d) => {
    const vector = featurize(d.text, { mode: MODE });
    return { y: d.label, x: vector, family: d.family };
  });
}

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

function metrics(scored, thr) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const s of scored) {
    const pred = s.p >= thr ? 1 : 0;
    if (pred === 1 && s.y === 1) tp++;
    else if (pred === 1 && s.y === 0) fp++;
    else if (pred === 0 && s.y === 0) tn++;
    else fn++;
  }
  const prec = tp + fp ? tp / (tp + fp) : 0;
  const rec = tp + fn ? tp / (tp + fn) : 0;
  const f1 = prec + rec ? (2 * prec * rec) / (prec + rec) : 0;
  return { tp, fp, tn, fn, precision: prec, recall: rec, f1, accuracy: (tp + tn) / (tp + fp + tn + fn) };
}

function bestThreshold(scored) {
  let best = { thr: 0.5, f1: -1 };
  for (let t = 0.05; t <= 0.951; t += 0.01) {
    const m = metrics(scored, t);
    if (m.f1 > best.f1) best = { thr: Number(t.toFixed(2)), f1: m.f1 };
  }
  return best;
}

function scoreAll(w, b, docs) {
  return docs.map((d) => {
    let z = b;
    for (const [i, v] of d.x) z += w[i] * v;
    return { y: d.y, p: sigmoid(z), family: d.family };
  });
}

const train = load('train');
const val = load('val');
console.log(`mode=${MODE} train=${train.length} val=${val.length} features/doc~${Math.round(train.reduce((a, d) => a + d.x.length, 0) / train.length)}`);

const w = new Float32Array(DIM);
let b = 0;

const pos = train.filter((d) => d.y === 1).length;
const neg = train.length - pos;
const cw = { 1: train.length / (2 * pos), 0: train.length / (2 * neg) };
console.log(`class weights attack=${cw[1].toFixed(2)} benign=${cw[0].toFixed(2)}`);

let best = { f1: -1 };
for (let ep = 1; ep <= EPOCHS; ep++) {
  const order = train.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let loss = 0;
  for (const idx of order) {
    const d = train[idx];
    let z = b;
    for (const [fi, v] of d.x) z += w[fi] * v;
    const p = sigmoid(z);
    const g = (p - d.y) * cw[d.y];
    loss += -((d.y * Math.log(p + 1e-9)) + ((1 - d.y) * Math.log(1 - p + 1e-9)));
    b -= LR * g;
    for (const [fi, v] of d.x) {
      const gi = g * v;
      w[fi] -= LR * (gi + L2 * w[fi]);
    }
  }
  const vs = scoreAll(w, b, val);
  const t = bestThreshold(vs);
  const m = metrics(vs, t.thr);
  console.log(`epoch ${ep} loss=${(loss / train.length).toFixed(4)} val F1=${m.f1.toFixed(4)} P=${m.precision.toFixed(3)} R=${m.recall.toFixed(3)} thr=${t.thr}`);
  if (m.f1 > best.f1) best = { f1: m.f1, thr: t.thr, epoch: ep, precision: m.precision, recall: m.recall };
}

// Platt scaling on the validation split, so the score behaves like a probability.
let ca = 1, cb = 0;
const zs = val.map((d) => { let z = b; for (const [fi, v] of d.x) z += w[fi] * v; return { z, y: d.y }; });
for (let it = 0; it < 3000; it++) {
  let ga = 0, gb = 0;
  for (const { z, y } of zs) {
    const p = 1 / (1 + Math.exp(-(ca * z + cb)));
    ga += (p - y) * z;
    gb += (p - y);
  }
  ca -= (0.05 * ga) / zs.length;
  cb -= (0.05 * gb) / zs.length;
}
const calP = zs.map(({ z, y }) => ({ y, p: 1 / (1 + Math.exp(-(ca * z + cb))) }));
const calThr = (() => { let best = { thr: 0.5, f1: -1 }; for (let t = 0.05; t <= 0.951; t += 0.01) { const m = metrics(calP, t); if (m.f1 > best.f1) best = { thr: Number(t.toFixed(2)), f1: m.f1 }; } return best; })();
console.log(`calibration a=${ca.toFixed(3)} b=${cb.toFixed(3)} -> val F1=${calThr.f1.toFixed(4)} at thr=${calThr.thr}`);

// quantise to int8
let maxAbs = 0;
for (let i = 0; i < DIM; i++) maxAbs = Math.max(maxAbs, Math.abs(w[i]));
const scale = maxAbs / 127;
const q = new Int8Array(DIM);
for (let i = 0; i < DIM; i++) q[i] = Math.max(-127, Math.min(127, Math.round(w[i] / scale)));

fs.mkdirSync('model', { recursive: true });
const payload = {
  version: 1,
  mode: MODE,
  dim: DIM,
  scale,
  bias: b,
  calA: ca,
  calB: cb,
  threshold: 0.5,
  trained: { docs: train.length, epochs: best.epoch, valF1: best.f1, valPrecision: best.precision, valRecall: best.recall },
  weights: Buffer.from(q.buffer, q.byteOffset, q.byteLength).toString('base64')
};
fs.writeFileSync(OUT, JSON.stringify(payload));
console.log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB) best val F1=${best.f1.toFixed(4)} thr=${best.thr}`);
