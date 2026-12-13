# Cross-artifact review · 026-connect-t3-agents

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | HostTurn.turnRef | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for disconnect and retry. Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.

**Scope review** — No composer installation, credentials in snapshots or writable production agents. **Boundary review** — A completed child thread does not by itself establish a verified model, human decision or external effect. Record each independently.

**Coverage** — Five requirements have task and verification links. Compare A03, A04, A08, A13, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — T3 retries an interrupted operation or an answer lacks authenticated ownership. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
