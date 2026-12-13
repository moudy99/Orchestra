# Cross-artifact review · 029-isolate-workspace

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Workspace.leaseToken | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for workspace identity. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

**Scope review** — Use a generated repository for tests. No push, reset, automatic stash or removal of user work. **Boundary review** — Separate working trees protect the developer’s existing edits. Locking a display path alone misses alternate paths to the same workspace.

**Coverage** — Five requirements have task and verification links. Compare A14, A15 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A second run requests the same writable location or the parent moves. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
