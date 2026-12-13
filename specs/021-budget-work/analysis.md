# Cross-artifact review · 021-budget-work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Budget.visitCount | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for a precise boundary. Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.

**Scope review** — No billing estimates, platform timeout changes or forced termination of an unverified writer. **Boundary review** — Elapsed wall time across a user question would consume compute the user never used. Summing parallel tests would triple a shared interval.

**Coverage** — Five requirements have task and verification links. Compare A12, A14 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The next action would start visit 101 or time is exhausted. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
