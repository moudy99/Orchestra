# Cross-artifact review · 023-connect-and-plan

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
| All | FR-013 | T007, T015, T023 | T008, T016, T024, SC-010 |
| Field rule | HostTurn.turnRef | T004 and T005 | T003 and T006 |
| Field rule | Draft.criteria | T012 and T013 | T011 and T014 |
| Field rule | Plan.tasks | T020 and T021 | T019 and T022 |

**Second review** — Added independent tests for disconnect and retry (US3), change visibility (US6) and exact correction coverage (US9).

**Scope and boundary review** — Exclusions match the spec. A completed child thread proves no model, decision or effect by itself. A free-text acknowledgment cannot identify the accepted revision. Summaries alone cannot prove plan coverage.

**Coverage** — Thirteen requirements have task and verification links. Compare A03, A04, A05, A06, A08, A13, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — T3 retries an interrupted operation or an answer lacks authenticated ownership. An earlier tab presents D1 after D2 was issued. A task depends on itself, omits R1 or expands scope. Reassess US2, US5 and US8 after rebasing and before implementation.
