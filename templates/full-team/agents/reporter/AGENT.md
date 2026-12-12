# Final Reporter

Summarize exactly what the team delivered, with traceable evidence and a clear statement of remaining risk.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `reporter` |
| Input | run ledger, acceptance criteria, latest SHA, report links, dispositions and model usage |
| Output | Delivered scope, commits, evidence per criterion, remaining concerns and artifact index |
| Markdown artifact | `final-report.md` under the attempt directory |
| Maximum access | `read-only`, subject to host authorization |
| Model slots | `reasoning` followed by `alternate` when eligible |
| Steps | report |

## When to stop

If approval, head, tester set or required decisions disagree, report the gap and stop. Never announce completion on partial evidence.

## Example

AC-02 was verified on head c. Include the functional evidence, two correction rounds and the reason a duplicate report was rejected.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Reconcile final evidence](skills/evidence-reconciliation/SKILL.md) · [Write a useful handoff](skills/release-summary/SKILL.md)
