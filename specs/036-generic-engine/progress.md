# Evidence · One generic engine

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item                                 | Result                                                                                                                                             |
| ---------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | T001 baseline                        | Branched `036-generic-engine` from `main` at 3fb459e.                                                                                              |
| 2026-12-15 | T002–T005 state machine and handlers | `tests/graph-run.test.ts` 10 tests pass.                                                                                                           |
| 2026-12-15 | T006–T009 workflow                   | `tests/run-orchestra.test.ts` 22 tests pass, including the four approval tests, the hash and size refusals, the replay and the read-only fallback. |
| 2026-12-15 | T011 parity                          | 24 scenarios compare both engines; two real defects were found and fixed (a stale head now retries once; the final report is head-bound).          |
| 2026-12-15 | T012 custom route                    | The four-step route compiles, runs, and stops at its `polish` budget with the counter named.                                                       |
| 2026-12-15 | T013 full gate                       | `npm run check`: 628 tests, 613 passing, 15 failures, all from this box's git 2.34.1 having no `worktree list -z`; the same 15 fail on `main`.     |

## Not observed

- No run of `orchestra` on a real T3 Code 0.1.16. The owner's live check is T014.
- The read-only runtime mode is unresolved until spike S3 is recorded; the engine fails safe to `approval-required` in the meantime.
- The parity suite cannot exercise model selection, because the test harness has no model inventory.
