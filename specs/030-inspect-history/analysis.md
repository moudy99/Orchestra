# Cross-artifact review · 030-inspect-history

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
| All | FR-013 | T007, T014 and T021 | T024, SC-010 |
| Field rule | ReportView.availability | T004 and T005 | T003 and T006 |
| Field rule | HistoryPage.nextCursor | T011 and T012 | T010 and T013 |
| Field rule | RestartChoice.mode | T018 and T019 | T017 and T020 |

**Merge review** — The three archived features share one inspectability requirement (FR-013), one reopen check (SC-010, T024) and one acceptance file. The history browsing exclusion of new runs is scoped to browsing, so the rerun stories keep their deliberate new run. Every story, scenario and exclusion is kept.

**Boundary review** — Reports are untrusted input even when they came from a configured provider. An old approval authorizes only its original subject.

**Coverage** — Thirteen requirements have task and verification links. Compare A07, A14, A16, A17, A21, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A changed or unsafe report after access changed, revoked access during pagination and a revoked permission or uncertain write before restart. Reassess US2, US5 and US8 after rebasing and before implementation.
