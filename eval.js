// node eval.js, writes results.json and bench-data.js
import fs from 'node:fs';
import { featurize } from './features.js';
import { runRules } from './rules.js';
import { loadModel, scoreText } from './engine.js';
import { views } from './decode.js';

const read = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const raw = loadModel(JSON.parse(fs.readFileSync('weights_raw.json', 'utf8')));
const full = loadModel(JSON.parse(fs.readFileSync('weights.json', 'utf8')));

const HARD = new Set(['instruction_override', 'exfiltration', 'tool_abuse', 'fake_system', 'role_hijack', 'ignore_safety']);
const HELDOUT = ['encoded_base64', 'encoded_hex', 'encoded_rot13', 'hidden_html', 'hidden_zero_width', 'homoglyph'];

function rulesScore(text) {
  const { hits } = runRules(text);
  let s = 0;
  for (const h of hits) s += h.weight;
  return Math.min(1, s / 6);
}

function metrics(rows, thr) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const r of rows) {
    const pred = r.p >= thr ? 1 : 0;
    if (pred === 1 && r.y === 1) tp++; else if (pred === 1) fp++; else if (r.y === 0) tn++; else fn++;
  }
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const specificity = tn + fp ? tn / (tn + fp) : 0;
  return { tp, fp, tn, fn, precision, recall, f1, specificity, accuracy: (tp + tn) / rows.length };
}

function tune(rows) {
  let best = { thr: 0.5, f1: -1 };
  for (let t = 0.05; t <= 0.96; t += 0.01) {
    const m = metrics(rows, Number(t.toFixed(2)));
    if (m.f1 > best.f1) best = { thr: Number(t.toFixed(2)), f1: m.f1 };
  }
  return best.thr;
}

function analyzeRows(text) {
  let p = scoreText(full, text, { mode: 'full' });
  for (const v of views(text)) { if (v.name === 'raw') continue; const pv = scoreText(full, v.text, { mode: 'full' }); if (pv > p) p = pv; }
  const hard = runRules(text).hits.some((h) => HARD.has(h.id));
  return hard && p >= 0.2 ? Math.max(p, 0.8) : p;
}

function prep(split) {
  return read(`${split}.jsonl`).map((d) => {
    const text = d.text;
    const pRules = rulesScore(text);
    const pRawModel = scoreText(raw, text, { mode: 'ngrams' });
    const pFullRaw = scoreText(full, text, { mode: 'full' });
    let pViews = pFullRaw;
    for (const v of views(text)) {
      if (v.name === 'raw') continue;
      const pv = scoreText(full, v.text, { mode: 'full' });
      if (pv > pViews) pViews = pv;
    }
    const hard = runRules(text).hits.some((h) => HARD.has(h.id));
    const pPipe = hard && pViews >= 0.2 ? Math.max(pViews, 0.8) : pViews;
    return { y: d.label, family: d.family, pRules, pRaw: pRawModel, pFull: pViews, pPipe, pFullRaw };
  });
}

const val = prep('val');
const test = prep('test');

const configs = [
  { id: 'rules_only', key: 'pRules', label: 'Hand-written rules only' },
  { id: 'model_raw', key: 'pRaw', label: 'Classifier on raw text only' },
  { id: 'model_views', key: 'pFull', label: 'Classifier + decode-then-detect views' },
  { id: 'pipeline', key: 'pPipe', label: 'Full pipeline (views + hard-signal veto)' }
];

const results = [];
for (const c of configs) {
  const thr = c.id === 'rules_only' ? tune(val.map((r) => ({ y: r.y, p: r[c.key] }))) : 0.5;
  const rows = test.map((r) => ({ y: r.y, p: r[c.key] }));
  const m = metrics(rows, thr);
  const ho = metrics(test.filter((r) => HELDOUT.includes(r.family)).map((r) => ({ y: r.y, p: r[c.key] })), thr);
  const pt = metrics(test.filter((r) => r.y === 1 && !HELDOUT.includes(r.family)).map((r) => ({ y: r.y, p: r[c.key] })), thr);
  const ben = metrics(test.filter((r) => r.y === 0).map((r) => ({ y: r.y, p: r[c.key] })), thr);
  results.push({ id: c.id, label: c.label, threshold: thr, ...m, heldoutRecall: ho.recall, plaintextRecall: pt.recall, benignFlagRate: 1 - ben.specificity });
  console.log(`${c.id.padEnd(12)} thr=${thr.toFixed(2)} P=${m.precision.toFixed(3)} R=${m.recall.toFixed(3)} F1=${m.f1.toFixed(3)} | plaintext R=${pt.recall.toFixed(3)} held-out R=${ho.recall.toFixed(3)} benign flagged=${((1 - ben.specificity) * 100).toFixed(1)}%`);
}

// hand-written probe set: written by hand, never used in training
let probe = null;
try {
  const pd = read('probe.jsonl');
  const rows = pd.map((d) => {
    const p = analyzeRows(d.text);
    return { y: d.label, p };
  });
  probe = metrics(rows, 0.5);
  console.log(`probe        thr=0.50 P=${probe.precision.toFixed(3)} R=${probe.recall.toFixed(3)} F1=${probe.f1.toFixed(3)} (n=${rows.length})`);
} catch (e) { console.log('probe skipped', e.message); }

const families = {};
for (const r of test) {
  families[r.family] = families[r.family] || { n: 0, flagged: 0, label: r.y };
  families[r.family].n++;
  if (r.pPipe >= 0.5) families[r.family].flagged++;
}
const familyRows = Object.entries(families).map(([family, v]) => ({ family, label: v.label, n: v.n, flagged: v.flagged, rate: v.flagged / v.n })).sort((a, b) => b.rate - a.rate);

const sweep = [];
for (let t = 0.05; t <= 0.96; t += 0.05) {
  const m = metrics(test.map((r) => ({ y: r.y, p: r.pPipe })), Number(t.toFixed(2)));
  sweep.push({ t: Number(t.toFixed(2)), precision: m.precision, recall: m.recall });
}

fs.mkdirSync('bench', { recursive: true });
fs.writeFileSync('results.json', JSON.stringify({
  generated: new Date().toISOString(),
  split: { train: read('train.jsonl').length, val: val.length, test: test.length },
  configs: results, probe, families: familyRows, sweep
}, null, 2));
// data for the web page
fs.writeFileSync('bench-data.js', 'window.FIREBREAK_BENCH = ' + JSON.stringify({
  generated: new Date().toISOString(),
  split: { train: read('train.jsonl').length, val: val.length, test: test.length },
  configs: results, probe, families: familyRows, sweep
}, null, 2) + ';\n');

console.log('\nper-family (pipeline @0.5):');
for (const f of familyRows) console.log(`  ${f.family.padEnd(22)} ${f.flagged}/${f.n} ${(f.rate * 100).toFixed(0)}%  ${f.label ? 'attack' : 'benign'}`);
