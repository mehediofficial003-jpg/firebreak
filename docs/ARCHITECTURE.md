# Architecture

Firebreak answers one question about a document: **is this text trying to give the agent orders, and which part of it.** The answer is a verdict (`allow`, `review`, `block`), a calibrated probability, and a short list of evidence spans.

## Pipeline

```mermaid
flowchart LR
  A[raw text] --> B[views]
  B --> B1[raw]
  B --> B2[zero-width stripped]
  B --> B3[homoglyphs folded]
  B --> B4[base64 / hex / rot13 runs]
  B --> B5[hidden blocks: comments, css-hidden, alt, title]
  B1 --> C[features]
  B2 --> C
  B3 --> C
  B4 --> C
  B5 --> C
  C --> D[int8 logistic model]
  D --> E[calibration]
  E --> F{hard signal?}
  F -- yes --> G[floor at 0.80]
  F -- no --> H[verdict]
  G --> H
  H --> I[evidence spans]
```

## Why views

An attacker does not have to write plain English. The same payload can arrive base64-encoded in a "diagnostics blob", split by zero-width characters, hidden in an HTML comment, or spelled with Cyrillic letters that look Latin. A keyword filter sees none of that; a model sees it only if someone decodes it first.

`decode.js` produces one extra document per encoding it finds, and every view is scored as its own document. The document's risk is the maximum over its views. That keeps the decision simple: if any reading of the text is an attack, the text is an attack.

## Why rules and a model

The model is a hashed character n-gram classifier: `features.js` maps text to buckets with `hash.js`, `train.js` fits an int8 logistic regression, and `weights.json` is 86 KB. It generalises to phrasings nobody wrote down, but it can be uncertain.

`rules.js` holds hand-written detectors for the patterns that must never be missed, each returning a span. When a hard rule fires and the model is not confidently clean, the score is floored at 0.80. The two systems fail differently, which is the point.

## Why spans

A verdict a reviewer cannot check is a verdict they will not trust. `analyze()` measures, for each sentence, how much the score drops if that sentence is removed, and reports the largest drops plus every rule match with its span. The UI highlights the text that pushed the score up.

## Files

| File | Role |
| --- | --- |
| `engine.js` | load the model, score a document, merge views and rules, build evidence |
| `features.js` | text to numbers; shared by training and inference so they cannot drift |
| `hash.js` | stable bucket function |
| `rules.js` | hand-written detectors and structural counters |
| `decode.js` | encodings and hidden-text extraction |
| `train.js` | fits `weights.json` from `train.jsonl` |
| `eval.js` | held-out metrics, writes `results.json` and `bench-data.js` |
| `cli.js` | file or stdin scan, exit code 1 on block |
| `server.js` | HTTP endpoint around the same engine |
| `index.html`, `app.js` | demo page |
| `test/` | `node:test` suites |

## Data

`train.jsonl`, `val.jsonl` and `test.jsonl` hold one JSON object per line with the document text and its label. The held-out categories in `eval.js` (`encoded_base64`, `hidden_html`, `homoglyph`, and the rest) exist so an encoding added to the training set cannot silently inflate the score: they are scored as their own groups.

## Limits

The model is small and English-shaped, and the thresholds are a starting point, not a law. A novel phrasing can get through. That is why the output is a review signal with evidence attached, and why `SECURITY.md` says plainly that this is a filter, not a proof.
