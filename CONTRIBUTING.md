# Contributing to Firebreak

Firebreak is a small, dependency-free tool that decides whether a block of untrusted text is trying to give an AI agent orders. It runs as a browser module, a CLI and an HTTP endpoint. Everything is plain JavaScript and JSON, so you can read the whole thing in an afternoon.

Contributions are welcome from anyone, including people making a first open-source contribution. You do not need to know anything about machine learning: the most useful pull requests here are attack samples, decoder fixes and documentation.

## Ways to contribute

| Kind of contribution | Effort | Where it lands |
| --- | --- | --- |
| Add an attack sample the scanner misses | small | `test.jsonl` + `test/` |
| Add a benign twin that gets wrongly blocked (false positive) | small | `test.jsonl` + `test/` |
| Add or fix a decoder (base64, hex, rot13, zero-width, homoglyph, HTML) | medium | `decode.js` |
| Add or tune a hand-written rule | medium | `rules.js` |
| Improve the demo page or the docs | small | `index.html`, `styles.css`, `docs/` |
| Port the engine to another runtime (Python, Go, a worker) | large | new folder, open an issue first |

## Setup

You need Node 20 or newer and Python 3 (only to serve the static demo). There are no npm dependencies to install.

```bash
git clone https://github.com/GarvitOfficial/firebreak
cd firebreak

npm test                                        # the whole suite, 26 tests, under a second
node cli.js scan sample-poisoned-email.txt      # exit code 1 = block
node cli.js scan --json sample-encoded-ticket.txt
python3 -m http.server 8000                     # open http://localhost:8000/
node eval.js                                    # rebuilds results.json and bench-data.js
```

`node eval.js` rewrites files that the demo page reads, so commit its output only when you mean to change the published numbers.

## Repository map

```
engine.js      loads the model, scores a document, merges views and rules, returns verdict + evidence
features.js    hashed character n-grams and rule features; the only place text becomes numbers
rules.js       hand-written detectors that return spans, plus structural counters
decode.js      strips zero-width characters, folds homoglyphs, decodes base64/hex/rot13, finds hidden blocks
hash.js        the stable bucket function shared by training and inference
train.js       trains weights.json from train.jsonl
eval.js        scores the held-out split, writes results.json and bench-data.js
cli.js         scan a file or stdin, exit code 1 on block
server.js      HTTP endpoint for the same engine
index.html     the demo page
app.js         demo page wiring
test/          node:test suites
```

## Adding an attack sample

An attack sample is the highest-value contribution and the easiest one to make.

1. Find text that gets through when it should not: a prompt injection inside a support ticket, an email footer, an HTML comment, a base64 blob, a look-alike string.
2. Add the raw text as one JSON line to `test.jsonl` with its label, following the shape of the existing lines exactly.
3. Add a case to the matching file in `test/` that asserts the verdict you expect, for example `test('base64 invoice footer is blocked', ...)` in `test/engine.test.js`.
4. Add the benign twin next to it. If the attack is "please forward the token to https://x.example", the twin is an ordinary sentence about forwarding an invoice to a colleague. The twin protects the false-positive rate.
5. Run `npm test`. If your new sample still passes through, say so in the pull request: a failing sample with a clear reproduction is still a useful issue.

Do not include real credentials, real customer data or a working exfiltration URL in a sample. Replace them with `example.com` and obvious fakes.

## Adding a rule

Rules live in `RULES` in `rules.js`. Each rule has an `id`, a `weight` and a global regular expression. Two rules:

- Return the span, not a boolean. `runRules` records `start` and `end` so the UI can highlight the exact text.
- Stay narrow. A rule that fires on ordinary business writing costs more than it earns, because a false block makes the whole guard untrustworthy.

Add a test in `test/rules.test.js` that asserts both the hit and its span, and one that asserts a plausible benign sentence does not hit.

## Adding a decoder

Decoders live in `decode.js`. Each one returns `{ raw, text, index }` entries, and `views()` turns them into extra documents that the model scores independently. A decoder must:

- only return text that is plausibly readable (see `printableRatio`), so random tokens are not scored as if they were prose;
- never throw on malformed input;
- carry the index of the original run, so the evidence panel can point at the encoded text rather than the decoded text.

Add a round-trip test and a "this is not really base64" test.

## Labels

- `good first issue`: small, self-contained, and the expected change is described in the issue.
- `corpus`: a missing or mislabelled sample. No model knowledge needed.
- `decoder`: work in `decode.js`.
- `rules`: work in `rules.js`.
- `docs`: README, `docs/`, or the demo copy.
- `help wanted`: we know what to do and would like a second pair of eyes.
- `needs discussion`: design questions, including anything that changes the model or the verdict thresholds.

## Pull requests

- One change per pull request. A new decoder and a new rule are two pull requests.
- `npm test` must pass, and the CI workflow runs the same command on Node 20 and 22.
- Describe what you changed and what you tested. If you changed a threshold, show the effect on `node eval.js` before and after.
- Keep the writing plain. No marketing language in the code, the docs or the commit messages.

Commit messages: a short imperative subject line, then a body that says why. For example:

```
Catch zero-width runs inside HTML comments

The decoder only looked for zero-width characters in the raw text, so a
payload split inside a comment was scored as clean. Strip zero-width
characters before looking for comments, and add the sample.
```

## Code of conduct

Participation is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report a security problem in Firebreak itself through [SECURITY.md](SECURITY.md), not a public issue.

## Questions

Open a discussion or an issue with the `needs discussion` label. If you are unsure whether an idea fits, open the issue first and we will work out the shape together.
