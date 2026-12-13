# Cross-artifact review · 034-version-workflows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | WorkflowRevision.executionDigest | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for meaningful revision identity. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

**Scope review** — No arbitrary scripts, graphical editor or changing active run bindings. **Boundary review** — A distinct editable format avoids weakening the fixed v1 contract. Immutable revisions preserve the evidence behind older runs.

**Coverage** — Five requirements have task and verification links. Compare A18, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — An imported revision has duplicate IDs, an unknown schema or a missing skill. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
