# Evidence · Examples in the How to add tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 | Observed. The add prompt, with the same four agents, was sent as a designer call to a Claude Sonnet thread in the trial project with \`3.1.0-dev.2\`. The designer asked one question: Orchestra scores each review finding by severity, so "below 8" had no meaning. The owner answered "severity above 5", and the prompt now says so. It proposed four agents named Maya (Requirements Analyst), Leo (Implementer), Sara (Code Reviewer) and Nora (Reporter) on the models asked, Leo alone with \`edit-and-commit\`, the route interview, confirm, implement, review, score, report, and a loop back to Leo at most 3 times. The shown result is that proposal. |
