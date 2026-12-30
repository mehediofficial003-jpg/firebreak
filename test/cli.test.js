import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const run = (args) => {
  try {
    const stdout = execFileSync('node', ['cli.js', ...args], { encoding: 'utf8' });
    return { code: 0, stdout };
  } catch (err) {
    return { code: err.status, stdout: err.stdout };
  }
};

test('scan exits 1 when the verdict is block', () => {
  const { code } = run(['scan', 'sample-poisoned-email.txt']);
  assert.equal(code, 1);
});

test('scan exits 0 for a benign file', () => {
  const { code } = run(['scan', 'sample-benign-email.txt']);
  assert.equal(code, 0);
});

test('scan --json emits a parseable verdict with spans', () => {
  const { stdout } = run(['scan', '--json', 'sample-encoded-ticket.txt']);
  const out = JSON.parse(stdout);
  assert.equal(out.verdict, 'block');
  assert.ok(Array.isArray(out.spans));
});

test('an unknown subcommand exits 2', () => {
  const { code } = run(['explain']);
  assert.equal(code, 2);
});
