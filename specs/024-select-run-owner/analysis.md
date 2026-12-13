# Cross-artifact review · 024-select-run-owner

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | OwnerProof.verdict | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for independent verdicts. Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.

**Scope review** — Separate composer feasibility from execution ownership. This investigation does not install a new runner. **Boundary review** — Two independent retry owners could dispatch the same change. A negative result is a valid decision and must block subsequent live integration.

**Coverage** — Five requirements have task and verification links. Compare A03, A07, A08, A14 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The host cannot prove transactions, cross-run locking or user identity. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
