# Cross-artifact review · 017-score-reviews

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Evaluation.scores | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for scoring boundaries. Compare scores 0, 5, 5.1, 10, -1 and 11. Require one reason per ID. Verify an explicit empty review separately from an absent review.

**Scope review** — Charging budgets and starting testers belong to later work. **Boundary review** — Exact ID comparison prevents one duplicate score from concealing a missing finding. Full Team uses numeric scores independently of contributor CI labels.

**Coverage** — Five requirements have task and verification links. Compare A06, A09 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A finding is missing, repeated or from another revision. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
