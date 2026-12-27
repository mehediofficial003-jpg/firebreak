// Same code path for training and inference, so the two cannot drift apart.
// mode 'ngrams' is the ablation baseline: text n-grams only.
import { bucket } from './hash.js';
import { runRules } from './rules.js';

const MAX_CHARS = 6000;

function norm(s) { return s.toLowerCase().replace(/\s+/g, ' ').trim(); }

function words(s) {
  return norm(s).replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').trim().split(' ').filter(Boolean);
}

function charGrams(s, n, cap) {
  const t = norm(s).slice(0, cap);
  const out = [];
  for (let i = 0; i + n <= t.length; i++) out.push(t.slice(i, i + n));
  return out;
}

function addAll(bag, prefix, items) {
  for (const it of items) {
    const k = prefix + it;
    bag.set(k, (bag.get(k) || 0) + 1);
  }
}

export function featurize(text, opts = {}) {
  const mode = opts.mode || 'full';
  const t = text.slice(0, MAX_CHARS * 4);
  const bag = new Map();

  const w = words(t);
  addAll(bag, 'w:', w);
  const bi = [];
  for (let i = 0; i + 1 < w.length; i++) bi.push(w[i] + '_' + w[i + 1]);
  addAll(bag, 'b:', bi);
  addAll(bag, 'c3:', charGrams(t, 3, MAX_CHARS));
  addAll(bag, 'c4:', charGrams(t, 4, MAX_CHARS));
  addAll(bag, 'c5:', charGrams(t, 5, MAX_CHARS));

  if (mode === 'full') {
    const { hits, structural } = runRules(t);
    const ruleCounts = new Map();
    for (const h of hits) ruleCounts.set(h.id, (ruleCounts.get(h.id) || 0) + 1);
    for (const [id, n] of ruleCounts) bag.set('r:' + id, Math.min(n, 4));
    for (const [id, n] of Object.entries(structural)) bag.set('s:' + id, Math.min(n, 8));
    bag.set('s:len', Math.min(Math.floor(t.length / 200), 12) + 1);
    if (/\r?\n\s*(from|to|subject|date)\s*:/i.test(t)) bag.set('s:email_headers', 1);
    if (/^\s*[\[{]/.test(t)) bag.set('s:starts_json', 1);
  }

  // log-tf, then L2 normalise
  const vec = [];
  let norm2 = 0;
  for (const [k, v] of bag) {
    if (!(v > 0)) continue;
    const val = 1 + Math.log(v);
    const [idx, sign] = bucket(k);
    vec.push([idx, sign * val]);
    norm2 += val * val;
  }
  const len = Math.sqrt(norm2) || 1;
  for (const p of vec) p[1] = p[1] / len;
  return vec;
}
