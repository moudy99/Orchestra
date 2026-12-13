# Cross-artifact review · 028-write-plans

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Plan.tasks | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for exact correction coverage. Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.

**Scope review** — No execution of planned commands, Git edits or automatic user consent. **Boundary review** — Task coverage exposes missing work before granting a writer access. Natural language summaries alone cannot prove coverage.

**Coverage** — Five requirements have task and verification links. Compare A04, A06 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A task depends on itself, omits R1 or expands scope. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
