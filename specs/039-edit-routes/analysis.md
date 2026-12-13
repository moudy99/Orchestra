# Cross-artifact review · 039-edit-routes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | GraphEdit.edgeIds | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for reversible removal. Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.

**Scope review** — No arbitrary code expressions, automatic graph repair or direct scheduler access. **Boundary review** — One reducer gives keyboard and pointer interaction identical semantics. Canvas position must never be interpreted as execution order.

**Coverage** — Five requirements have task and verification links. Compare A18, A19, A20 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — I remove a required edge or connect an unbounded cycle. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
