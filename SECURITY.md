# Security policy

## Reporting a vulnerability in Firebreak

Email 24f2001455@ds.study.iitm.ac.in with the details, or open a private security advisory on GitHub. Please do not open a public issue for a vulnerability.

Include the text that gets the wrong verdict, the verdict you expected, and the version or commit you tested. A minimal reproduction is worth more than a description.

We will acknowledge within a week, tell you what we think the fix is, and credit you in the release notes unless you would rather stay anonymous.

## What is in scope

- A payload that the scanner allows or reviews when it should block.
- A benign document that the scanner blocks, especially ordinary business email.
- A decoder that throws, hangs, or returns attacker-controlled text as trusted content.
- Anything in `server.js` that lets a request escape the sandbox of a single scan.

## What is not in scope

Firebreak is a filter, not a proof. A model can always be talked around by a novel phrasing, and the project does not claim otherwise: the README states the limits, and the verdict is one signal for a reviewer, not a replacement for one. Samples that are simply new phrasings of an attack are handled as normal contributions in [CONTRIBUTING.md](CONTRIBUTING.md), not as security reports.
