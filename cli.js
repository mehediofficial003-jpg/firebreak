#!/usr/bin/env node
// node cli.js scan [--json] <file|->   exit 1 when the verdict is block
import fs from 'node:fs';
import { loadModel, analyze } from './engine.js';

const [, , cmd, ...rest] = process.argv;
if (cmd !== 'scan') {
  console.error('usage: node cli.js scan [--json] [--quiet] <file|->');
  process.exit(2);
}
const asJson = rest.includes('--json');
const quiet = rest.includes('--quiet');
const target = rest.find((a) => !a.startsWith('--')) || '-';
const text = target === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(target, 'utf8');

const model = loadModel(JSON.parse(fs.readFileSync(new URL('./weights.json', import.meta.url), 'utf8')));
const r = analyze(model, text);

if (asJson) {
  console.log(JSON.stringify({ verdict: r.verdict, score: r.p, rules: r.rules.map((x) => x.id), views: r.viewScores.map((v) => ({ name: v.name, score: v.p })), spans: r.spans }, null, 2));
} else if (!quiet) {
  const bar = '█'.repeat(Math.round(r.p * 24)).padEnd(24, '·');
  console.log(`\n  ${r.verdict.toUpperCase()}   ${bar}  ${(r.p * 100).toFixed(1)}%`);
  if (r.rules.length) console.log(`  signals: ${[...new Set(r.rules.map((x) => x.id))].join(', ')}`);
  for (const v of r.viewScores) console.log(`  recovered (${v.name}): ${(v.p * 100).toFixed(0)}%  ${JSON.stringify(v.text.slice(0, 90))}`);
  for (const s of r.spans.slice(0, 3)) console.log(`  evidence: "${s.text.slice(0, 100)}" (-${(s.delta * 100).toFixed(0)})`);
  console.log('');
}
process.exit(r.verdict === 'block' ? 1 : 0);
