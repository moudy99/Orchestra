# Cross-artifact review · 040-recover-drafts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | EditorDraft.generation | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for stale save responses. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

**Scope review** — No provider requests or changes to active runs. **Boundary review** — A successful response for a prior edit is insufficient to mark newer work saved. Generation and parent solve different races.

**Coverage** — Five requirements have task and verification links. Compare A18, A20 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A second window published a new parent while I was editing. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
