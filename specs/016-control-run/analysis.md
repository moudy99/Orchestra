# Cross-artifact review · 016-control-run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope      | Requirement  | Implementation | Verification          |
| ---------- | ------------ | -------------- | --------------------- |
| US1        | FR-001       | T004           | T003, SC-001          |
| US1        | FR-002       | T005           | T003 and T008, SC-001 |
| US2        | FR-003       | T007           | T006, SC-002          |
| Both       | FR-004       | T007           | T008, SC-003          |
| US3        | FR-005       | T010           | T009, SC-004          |
| Field rule | Barrier.mode | T004 and T005  | T003 and T006         |

**Second review** — Added an independent test for stop takes precedence. Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.

**Scope review** — No removal of user files, termination of unrelated sessions or forced lease transfer. **Boundary review** — A durable stop barrier survives a process crash. Disabling a UI button alone cannot stop a pending worker.

**Coverage** — Five requirements have task and verification links. Compare A08, A14 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A writer is still running. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
