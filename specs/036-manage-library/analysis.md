# Cross-artifact review · 036-manage-library

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | LibraryEntry.normalizedName | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for restore conflicts. Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.

**Scope review** — No cross-project sync or destructive deletion. **Boundary review** — Stable IDs make rename and restore safe. Using names for references would misattribute earlier reports.

**Coverage** — Five requirements have task and verification links. Compare A18, A20, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — Another editor publishes first or a trimmed name collides. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
