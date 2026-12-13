# Cross-artifact review · 045-inspect-workflow

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | VisitView.visitId | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for stable historic selection. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

**Scope review** — No editing the pinned workflow or running commands from a diagram. **Boundary review** — Node identity alone loses earlier visits after a repeat. A stable visit selection preserves evidence during live updates.

**Coverage** — Five requirements have task and verification links. Compare A14, A20, A21 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A pause is pending or a tester is missing. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
