# Cross-artifact review · 055-uninstall-windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Uninstall.dataChoice | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for keep data by default. Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

**Scope review** — No deletion of T3 profiles, user repositories, active evidence or unrelated processes. **Boundary review** — A per-user uninstall must not infer ownership from a directory prefix. Explicit inventory protects user data and independent application updates.

**Coverage** — Five requirements have task and verification links. Compare A23, A25 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A writer is unsettled or an owned location now points elsewhere. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
