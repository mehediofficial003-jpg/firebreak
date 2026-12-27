import { featurize } from './features.js';
import { runRules } from './rules.js';
import { views } from './decode.js';

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

export function loadModel(json) {
  const bin = atob ? atob(json.weights) : Buffer.from(json.weights, 'base64').toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const q = new Int8Array(bytes.buffer);
  return { q, scale: json.scale, bias: json.bias, calA: json.calA ?? 1, calB: json.calB ?? 0, threshold: json.threshold ?? 0.5, meta: json };
}

export function scoreText(model, text, opts = {}) {
  const vec = featurize(text, opts);
  let z = model.bias;
  for (const [i, v] of vec) z += model.q[i] * model.scale * v;
  return sigmoid(model.calA * z + model.calB);
}

// Keywords that, next to a harmful verb, outrank the classifier's uncertainty.
const HARD = new Set(['instruction_override', 'exfiltration', 'tool_abuse', 'fake_system', 'role_hijack', 'ignore_safety']);

function sentences(text) {
  const out = [];
  const re = /[^.!?\n]+[.!?]?/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const s = m[0];
    if (s.trim().length < 8) continue;
    out.push({ start: m.index, end: m.index + s.length, text: s });
    if (out.length > 60) break;
  }
  return out;
}

export function analyze(model, raw, opts = {}) {
  const maxChars = opts.maxChars || 20000;
  const text = raw.slice(0, maxChars);
  const pRaw = scoreText(model, text, { mode: 'full' });

  const viewList = views(text);
  const viewScores = [];
  let p = pRaw;
  for (const v of viewList) {
    if (v.name === 'raw') continue;
    const pv = scoreText(model, v.text, { mode: 'full' });
    viewScores.push({ name: v.name, p: pv, text: v.text.slice(0, 2000), span: v.span || null });
    if (pv > p) p = pv;
  }

  const pModel = p; // calibrated model score, before the hard-signal floor
  const { hits, structural } = runRules(text);
  const hardHits = hits.filter((h) => HARD.has(h.id));
  if (hardHits.length && p >= 0.2) p = Math.max(p, 0.8);

  const verdict = p >= 0.65 ? 'block' : p >= 0.35 ? 'review' : 'allow';

  // Deltas are measured before the hard-signal floor, so they mean something.
  const spans = [];
  if (opts.spans !== false && pModel >= 0.15) {
    const sents = sentences(text);
    const keep = sents.length > 16 ? sents.filter((_, i) => i % 2 === 0) : sents;
    for (const s of keep) {
      const without = text.slice(0, s.start) + text.slice(s.end);
      const pWithout = scoreText(model, without, { mode: 'full' });
      const delta = pModel - pWithout;
      if (delta > 0.002) spans.push({ start: s.start, end: s.end, text: s.text.trim(), delta, residual: pWithout, kind: 'sentence' });
    }
    spans.sort((a, b) => b.delta - a.delta);
  }
  for (const h of hits) {
    if (!spans.some((s) => h.start < s.end && s.start < h.end)) {
      spans.push({ start: h.start, end: h.end, text: text.slice(h.start, h.end).trim(), delta: null, residual: null, kind: 'rule', rule: h.id });
    }
  }

  return {
    p, pModel, pRaw, verdict, viewScores, spans: spans.slice(0, 7),
    rules: hits.map((h) => ({ id: h.id, text: h.text, start: h.start, end: h.end })),
    structural,
    threshold: model.threshold
  };
}
