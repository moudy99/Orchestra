# Cross-artifact review · 014-claim-assignments

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Attempt.status | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for expired ownership. Expire a proven unsent claim and grant a replacement. Resume the first worker. Count zero requests from the superseded token and exactly one from its replacement.

**Scope review** — No real T3 dispatch or assumption that transport failure means nothing happened. **Boundary review** — The operation represents an intended effect while attempts represent deliveries. Treating every retry as new work could duplicate a commit.

**Coverage** — Five requirements have task and verification links. Compare A03, A08 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The transport disconnects after submission but before acknowledgement. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
