# Requirements review · 028-start-runs

[Spec](../spec.md) · [Analysis](../analysis.md)

- [x] CHK001 The actors and the W11b–W12a outcomes are stated in the primary stories US1, US4 and US7.
- [x] CHK002 US1, US2, US4, US5, US7 and US8 each specify setup, action and observable outcome.
- [x] CHK003 Each primary case is testably distinct from its refusal case: a late save reply from a parent published in a second window, a supported registration from an unsupported host build, and a single accepted send from a stale preflight confirmation.
- [x] CHK004 SC-001, SC-002, SC-004, SC-005, SC-007, SC-008 and SC-010 identify the count, repetition and comparison evidence.
- [x] CHK005 Exclusions are explicit in the spec's assumptions and boundaries.
- [x] CHK006 Technical choices and field rules are delegated to the plan and data model.
- [x] CHK007 FR-004, FR-008 and FR-012 have explicit tests for stale save responses, project switch and composition keys in US3, US6 and US9 and SC-003, SC-006 and SC-009.

These checks cover the written specification only. Implementation tasks remain open.
