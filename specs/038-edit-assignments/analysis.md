# Cross-artifact review · 038-edit-assignments

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | AssignmentDraft.alternates | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for reset inheritance. Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

**Scope review** — No API-key editor and no live role execution in preview. **Boundary review** — A step override needs its own identity since Staff performs two distinct evaluations. Editing the role directly changes both assignments.

**Coverage** — Five requirements have task and verification links. Compare A18, A20 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A skill exceeds the role ceiling or an alternate repeats the primary. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
