# Cross-artifact review · 041-register-composer

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Contribution.surfaceId | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for project switch. Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

**Scope review** — No DOM injection, host patch, overlay, automatic frontend replacement or provider-only simulation of the button. **Boundary review** — A working library command cannot prove a bundled composer contribution. Without an approved hook this feature remains blocked after fixture work.

**Coverage** — Five requirements have task and verification links. Compare A01, A02, A20 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The host build changes or registration is unsupported. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
