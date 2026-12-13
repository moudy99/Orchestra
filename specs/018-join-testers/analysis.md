# Cross-artifact review · 018-join-testers

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope      | Requirement                   | Implementation | Verification          |
| ---------- | ----------------------------- | -------------- | --------------------- |
| US1        | FR-001                        | T004           | T003, SC-001          |
| US1        | FR-002                        | T005           | T003 and T008, SC-001 |
| US2        | FR-003                        | T007           | T006, SC-002          |
| Both       | FR-004                        | T007           | T008, SC-003          |
| US3        | FR-005                        | T010           | T009, SC-004          |
| Field rule | TestGroup.requiredAssignments | T004 and T005  | T003 and T006         |

**Second review** — Added an independent test for selective retry. Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.

**Scope review** — Defect evaluation and live test environment setup are separate. **Boundary review** — Membership is stronger than counting results. A duplicate cannot stand in for a missing tester and a rename cannot reset progress.

**Coverage** — Five requirements have task and verification links. Compare A10, A14 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — UI replies for H1 or its assignment is cancelled. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
