# Cross-artifact review · 030-verify-commit

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | WriteIntent.parentSha | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for changed tree proof. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

**Scope review** — No remote publication or deleting failed work. Host commits and local commits must be mutually exclusive. **Boundary review** — A branch tip alone cannot identify who wrote a commit. Separate effect evidence prevents adopting an unrelated change on restart.

**Coverage** — Five requirements have task and verification links. Compare A08, A14, A15 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A hook fails, an extra path is staged or another writer changes HEAD. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
