# Cross-artifact review · 023-fallback-models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Fallback.reason | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for exhausted alternatives. Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

**Scope review** — No silent provider substitution, expanded access or retry after an unknown charge. **Boundary review** — A model switch can change the data recipient. Explicitly approved bindings and effect reconciliation protect both privacy and idempotency.

**Coverage** — Five requirements have task and verification links. Compare A03, A13, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The primary was denied a tool or its write is uncertain. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
