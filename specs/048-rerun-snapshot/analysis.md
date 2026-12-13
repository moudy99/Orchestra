# Cross-artifact review · 048-rerun-snapshot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | RestartChoice.mode | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for a deliberate new start. Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

**Scope review** — No alteration of historical results or reuse of old execution credentials. **Boundary review** — An old approval authorizes only its original subject. A fresh run must pass preflight again even when its team bytes are unchanged.

**Coverage** — Five requirements have task and verification links. Compare A07, A14, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A historical permission was revoked or a write remains uncertain. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
