# Requirements review · 022-own-runs

[Spec](../spec.md) · [Analysis](../analysis.md)

- [x] CHK001 The actors and W04b outcome are stated in the primary stories US1, US4 and US7.
- [x] CHK002 US1, US2, US4, US5, US7 and US8 each specify setup, action and observable outcome.
- [x] CHK003 Each accepted case is distinguishable from its refusal: a restart-safe candidate from an unproven host, a committed journal from an interrupted or unsupported migration, and a verified local reconnect from an untrusted peer or message.
- [x] CHK004 SC-001 through SC-010 identify the count, repetition and comparison evidence.
- [x] CHK005 Exclusions are explicit. No new runner, no fallback to an empty database, no open web listener, second writable journal or new UI shell.
- [x] CHK006 Technical choices and field rules are delegated to the plan and data model.
- [x] CHK007 FR-004, FR-008 and FR-012 have explicit tests in US3, US6 and US9 and SC-003, SC-006 and SC-009.

These checks cover the written specification only. Implementation tasks remain open.
