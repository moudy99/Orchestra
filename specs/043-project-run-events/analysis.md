# Cross-artifact review · 043-project-run-events

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | ViewCursor.sequence | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for cursor expiration. Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.

**Scope review** — No mutation of the event journal, durable retry policy or host-specific UI styling. **Boundary review** — One contiguous cursor prevents chat and workflow from diverging. Rebuilding a projection must never resubmit an operation.

**Coverage** — Five requirements have task and verification links. Compare A03, A14, A21 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The cursor expires or two payloads disagree at the same sequence. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
