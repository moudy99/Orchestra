# Cross-artifact review · 022-bind-roles

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Binding.skillDigests | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for step isolation. Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

**Scope review** — No credential storage, live provider invocation or fallback dispatch. **Boundary review** — A prompt can guide a model but cannot enforce tool isolation. Require independent provider capability evidence before any real call.

**Coverage** — Five requirements have task and verification links. Compare A03, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The host cannot deliver the system prompt or a skill requests a forbidden tool. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
