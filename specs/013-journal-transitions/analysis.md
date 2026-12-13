# Cross-artifact review · 013-journal-transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope      | Requirement                | Implementation | Verification          |
| ---------- | -------------------------- | -------------- | --------------------- |
| US1        | FR-001                     | T004           | T003, SC-001          |
| US1        | FR-002                     | T005           | T003 and T008, SC-001 |
| US2        | FR-003                     | T007           | T006, SC-002          |
| Both       | FR-004                     | T007           | T008, SC-003          |
| US3        | FR-005                     | T010           | T009, SC-004          |
| Field rule | Transition.expectedVersion | T004 and T005  | T003 and T006         |

**Second review** — Added an independent test for commit ordering. Read from version 4 while the transaction is open, then retry after rollback. Observe either sequence 9 or 11, never an intermediate sequence 10.

**Scope review** — No selected production persistence driver or automatic external effects. **Boundary review** — A transaction may contain several events. Treating event sequence and state version as the same number would misclassify valid answers.

**Coverage** — Five requirements have task and verification links. Compare A07, A08, A14 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — Two workers act on version 4 or a write fails midway. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
