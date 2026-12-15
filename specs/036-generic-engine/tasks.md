# Tasks · One generic engine

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

- [x] T001 Read phase 3 of the 2.0 plan, `src/adapters/t3/{full-team,stages,briefs,runtime,requests}.ts`, `src/domain/{decisions,graph,graph-safety,revision}.ts` and `tests/run-live-team.test.ts`. Branch `036-generic-engine` from `main`.

## US1 to US3 · The state machine and the handlers

- [x] T002 [FR-01, FR-09, FR-10, FR-13] `src/domain/graph-run.ts` with `startRun` and `advance`, and `tests/graph-run.test.ts` (10 tests).
- [x] T003 [FR-01, FR-07] `src/adapters/t3/kinds/common.ts`: the machinery moved out of `stages.ts`, keyed by assignment rather than role id.
- [x] T004 [FR-01] One handler per kind in `src/adapters/t3/kinds/`, and `src/adapters/t3/reports.ts`.
- [x] T005 [FR-01] `composeBrief` in `src/adapters/t3/briefs.ts`.

## US4 to US6 · The workflow

- [x] T006 [FR-02, FR-03, FR-04] `src/adapters/t3/orchestra.ts`: intake, library read, digest re-check, title, tags, subject.
- [x] T007 [FR-05, FR-06] `kinds/human.ts`: always ask, refuse a thread-mode mark under `always`, record `approvedBy`.
- [x] T008 [FR-16] `kinds/mode.ts`: `readOnlyMode(provider) ?? "approval-required"`.
- [x] T009 [FR-14] A stopped run calls `T3.stop`.

## US7 · Tests

- [x] T010 [FR-01 to FR-19] `tests/support/orchestra.ts` and `tests/run-orchestra.test.ts`.
- [x] T011 [FR-19] `tests/run-orchestra-parity.test.ts`, comparing both engines.
- [x] T012 [FR-01, FR-10] `tests/run-orchestra-equivalence.test.ts`: the custom four-step route and its budget.

## Verification

- [x] T013 `npm run check` here: 628 tests, 613 passing, 15 failures that are all this box's git 2.34.1.
- [ ] T014 The live checks the owner must run: start `orchestra` from a real T3 Code 0.1.16 with a saved revision and watch one run to its final report. Recorded as not observed.
