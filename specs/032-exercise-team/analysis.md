# Cross-artifact review · 032-exercise-team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Journey.groupIds | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for one tester is sufficient when selected. Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

**Scope review** — Fixture integration first. A live pilot and final evidence export are separate. **Boundary review** — Reusing the same correction path prevents a tester-discovered bug from skipping independent review. Isolated test work avoids interference between testers.

**Coverage** — Five requirements have task and verification links. Compare A10, A11, A12, A14, A15 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — One tester is missing, an old H2 result arrives or Staff remains uncertain. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
