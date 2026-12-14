# Cross-artifact review · 021-bind-models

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
| Field rule | Budget.visitCount | T004 and T005 | T003 and T006 |
| Field rule | Binding.skillDigests | T012 and T013 | T011 and T014 |
| Field rule | Fallback.reason | T020 and T021 | T019 and T022 |

**Second review** — Added independent tests for a precise boundary (US3), step isolation (US6) and exhausted alternatives (US9).

**Scope and boundary review** — Exclusions match the spec. Run time is a union of active intervals. Tool isolation needs host evidence, not prompt text. A fallback reaches only an approved binding within the remaining budget, so it follows both earlier groups.

**Coverage** — Thirteen requirements have task and verification links. Compare A03, A12, A13, A14, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The next action would start visit 101 or time is exhausted. The host cannot deliver the system prompt or a skill requests a forbidden tool. The primary was denied a tool or its write is uncertain. Reassess US2, US5 and US8 after rebasing and before implementation.
