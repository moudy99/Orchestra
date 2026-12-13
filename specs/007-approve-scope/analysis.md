# Cross-artifact review · 007-approve-scope

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Answer.choice | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for revision feedback. Race different request keys at version 8. Commit one answer and reject the stale loser. Inject failure after reserving the action and require a complete rollback.

**Scope review** — Actual Planner dispatch, persistent storage and T3 authentication are separate features. **Boundary review** — A receipt resolves a lost response even after Q2 closes. A version check first would incorrectly reject that retry.

**Coverage** — Five requirements have task and verification links. Compare A04, A05, A07 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A second tab still shows D1 or a report claims approval. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
