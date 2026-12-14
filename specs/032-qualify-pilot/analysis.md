# Cross-artifact review · 032-qualify-pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T024, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| US3 | FR-004 | T009 | T008, SC-003 |
| US4 | FR-005 | T011 | T010, SC-004 |
| US4 | FR-006 | T012 | T010 and T024, SC-004 |
| US5 | FR-007 | T014 | T013, SC-005 |
| US6 | FR-008 | T016 | T015, SC-006 |
| US7 | FR-009 | T018 | T017, SC-007 |
| US7 | FR-010 | T019 | T017 and T024, SC-007 |
| US8 | FR-011 | T021 | T020, SC-008 |
| US9 | FR-012 | T023 | T022, SC-009 |
| All reopened | FR-013 | T007, T014 and T021 | T024, SC-010 |
| Field rule | Upgrade.stage | T004 and T005 | T003 and T006 |
| Field rule | Uninstall.dataChoice | T011 and T012 | T010 and T013 |
| Field rule | Qualification.caseResults | T018 and T019 | T017 and T020 |

**Merge review** — The three archived features share one inspectability requirement (FR-013), one reopen check (SC-010, T024) and one acceptance file. Every story, scenario, exclusion and all 25 acceptance cases are kept.

**Scope review** — The exclusions in the [spec](spec.md) and the boundaries in [research](research.md) apply.

**Coverage** — Thirteen requirements have task and verification links. Compare A01–A25 to [quickstart](quickstart.md). No implementation, host or release outcome is certified by this review.

**Residual risk** — The US2, US5 and US8 conflicts. Reassess them after rebasing and before implementation.
