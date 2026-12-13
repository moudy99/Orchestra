# Cross-artifact review · 027-interview-user

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Draft.criteria | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for change visibility. Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

**Scope review** — No editing the codebase and no plan generation before approval. **Boundary review** — Explicit deltas let the owner see scope changes. A free-text acknowledgment cannot identify which revision was accepted.

**Coverage** — Five requirements have task and verification links. Compare A04, A05 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — An earlier tab presents D1 after D2 was issued. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
