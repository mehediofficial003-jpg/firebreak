# Roadmap

This is what is planned and roughly in what order. Everything here is open to discussion; nothing is a promise. Issues labelled `good first issue` are the fastest way in.

## Now

- **Wider attack corpus.** More real-world phrasings in `test.jsonl`, each with a benign twin: support-ticket injections, calendar-invite payloads, markdown image exfiltration, tool-output poisoning.
- **False-positive budget.** A published rate on ordinary business email, measured on every change, so a rule cannot quietly start blocking invoices.
- **Evidence panel in the demo.** Show the decoded text next to the encoded run, so a reviewer can see what the model saw.

## Next

- **PDF and DOCX input** in the CLI, since agents read attachments more often than plain text.
- **Streaming scan** for long tool outputs, so a 200 KB page does not have to be held in memory.
- **A second runtime.** A Python port of `decode.js` + `rules.js` + the int8 model, so the same verdicts are available outside Node.
- **Calibration report.** A reliability diagram on the held-out split, published with `results.json`.

## Later

- **Per-deployment thresholds.** An allow/review/block curve a user can set from their own false-positive tolerance.
- **Adapter for agent frameworks.** A thin wrapper that scans tool results before they reach the model, with the verdict in the tool's own response shape.
- **Language coverage.** Decoders and rules are English-shaped today; homoglyph folding already crosses scripts, but the rules do not.

## Not planned

- Becoming a general content-moderation tool. Firebreak answers one question: is this text trying to instruct the agent.
- A hosted service. The point is that it runs where the agent runs, with no API key.
