# Cross-artifact review · 029-follow-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| US3 | FR-004 | T010 | T009, SC-003 |
| US4 | FR-005 | T012 | T011, SC-004 |
| US4 | FR-006 | T013 | T011 and T016, SC-004 |
| US5 | FR-007 | T015 | T014, SC-005 |
| US6 | FR-008 | T018 | T017, SC-006 |
| US7 | FR-009 | T020 | T019, SC-007 |
| US7 | FR-010 | T021 | T019 and T024, SC-007 |
| US8 | FR-011 | T023 | T022, SC-008 |
| US9 | FR-012 | T026 | T025, SC-009 |
| US1, US2, US4, US5, US7, US8 | FR-013 | T007, T015 and T023 | T008, T016 and T024, SC-010 |
| Field rule | ChatActivity.actualModel | T004 and T005 | T003 and T006 |
| Field rule | VisitView.visitId | T012 and T013 | T011 and T014 |
| Field rule | ProjectSettings.revision | T020 and T021 | T019 and T022 |

**Merge review** — The three archived features share one inspectability requirement (FR-013) and one reopen criterion (SC-010). Every story, scenario and exclusion is kept.

**Coverage** — Thirteen requirements have task and verification links. Compare A03, A04, A13, A14, A17, A20, A21, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — Reassess US2, US5 and US8 after rebasing and before implementation.
