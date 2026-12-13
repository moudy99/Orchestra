# Cross-artifact review · 009-correlate-results

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Delivery.eventId | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for conflicting redelivery. Replay E7 from a different trusted source, then reuse the original key with changed bytes. Verify source isolation and an immutable original digest.

**Scope review** — No new scheduler, subscriptions or live provider requests. **Boundary review** — Thread labels and model names can repeat. Correlation by persisted attempt and source survives a display-name change.

**Coverage** — Five requirements have task and verification links. Compare A03, A05, A10 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A1 was superseded or a parent digest differs. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
