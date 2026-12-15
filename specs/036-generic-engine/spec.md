# 036 · One generic engine that runs any compiled orchestration

**Feature branch** `036-generic-engine` · 2.0 phase 3 · [2.0 plan](../../docs/ORCHESTRA_2_PLAN.md) · 2026-12-15 · Ready for review

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As the owner of a T3 Code installation, I want one live workflow, `orchestra`, that runs any orchestration I have compiled and saved, with the same safety as the Full Team workflow: a person approves the scope, writers are verified against Git, corrections are counted and limited, retries count only from the app, and a run that stops is recorded as stopped.

## Scope

Phase 3 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md), section 8, as one spec, one branch and one PR. The plan is the specification; this file states the outcomes, the exclusions and the tests that prove them.

## Exclusions

- No installer or packaging change. Shipping this engine in the payload is phase 4.
- No composer, panel, notice, Settings page or designer. Those are phases 5 to 7.
- No change to the Full Team workflow, which stays registered until 2.1 so runs in flight can finish.
- The read-only runtime mode depends on spike S3. S3 found that only `approval-required` stops writes for Codex and Claude, which is what the engine's fallback already passes ([results](../035-orchestration-library/progress.md#phase-0-results)).

## Requirements and tests

| #     | Requirement                                                                                                                                          | Test                                                                                                         |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| FR-01 | Any compiled revision runs: node kinds, roles, ports, models and repeats come from the revision, not from step ids                                   | `tests/run-orchestra.test.ts` (full run), `tests/run-orchestra-equivalence.test.ts` (custom four-step route) |
| FR-02 | A missing or damaged revision stops before any agent runs                                                                                            | `run-orchestra.test.ts` (missing, damaged digest)                                                            |
| FR-03 | The run is titled, tagged with `orch:`/`rev:`/`ticket:` and linked to its thread when a `threadId` is present                                        | `run-orchestra.test.ts` (title, tags, subject)                                                               |
| FR-04 | A request whose hash does not match, or is larger than 128 KiB, is refused before any agent runs                                                     | `run-orchestra.test.ts` (hash, size)                                                                         |
| FR-05 | Scope approval always asks; a request file cannot claim a mode; a `thread-mode:` answer is refused under `always` and accepted under `follow-thread` | `run-orchestra.test.ts` (four approval tests)                                                                |
| FR-06 | An approval without an app answer is held                                                                                                            | `run-orchestra.test.ts`                                                                                      |
| FR-07 | A writer is verified: the branch must be the run branch, the commit must be new and the tip, and the branch must contain the starting commit         | `run-orchestra.test.ts` (wrong branch, no new commit), `run-orchestra-parity.test.ts` (unrelated branch)     |
| FR-08 | A writer that fails is paused, keeps its thread, and is never retried on another model; a read-only agent may fall back on a capacity error          | `run-orchestra-parity.test.ts` (writer failure, app-only retry)                                              |
| FR-09 | Review, score, test, bug and final reports are head-bound; a stale one is retried once with the reason and then stops                                | `run-orchestra-parity.test.ts` (stale review, stale report, branch moved)                                    |
| FR-10 | Corrections are charged to their counter and their issue, and stop at the revision's limits                                                          | `graph-run.test.ts`, `run-orchestra-parity.test.ts` (review allowance, per-issue allowance)                  |
| FR-11 | Tester coverage, duplicate bug ids and partial decisions are held, retried once and then paused                                                      | `run-orchestra.test.ts`, `run-orchestra-parity.test.ts` (coverage, shared ids, partial decisions)            |
| FR-12 | An inconclusive bug is ruled only by an app answer                                                                                                   | `run-orchestra.test.ts`, `run-orchestra-parity.test.ts` (ruling valid, app-only ruling)                      |
| FR-13 | The step cap and the run clock stop a run                                                                                                            | `graph-run.test.ts`, `run-orchestra-parity.test.ts` (run clock)                                              |
| FR-14 | A stopped run calls `T3.stop`, so T3 records it as stopped rather than completed                                                                     | `run-orchestra-parity.test.ts` (limits, stale report)                                                        |
| FR-15 | Journal names are unique per visit, so a run replays from any point of its journal                                                                   | `run-orchestra.test.ts` (replay from every prefix)                                                           |
| FR-16 | Read-only agents fail safe to `approval-required` until S3 is recorded                                                                               | `run-orchestra.test.ts`                                                                                      |
| FR-17 | Testers run in a worktree of the run branch when a base ref is given                                                                                 | `run-orchestra.test.ts`                                                                                      |
| FR-18 | Every later role is told which requirements revision the user approved                                                                               | `run-orchestra.test.ts`                                                                                      |
| FR-19 | The new engine behaves as the Full Team engine does on shared scenarios                                                                              | `run-orchestra-parity.test.ts` (24 scenarios)                                                                |

## Equivalence and what is not ported

`tests/run-orchestra-parity.test.ts` drives both engines with the same script and answers and compares finished-or-stopped, final head and correction count. It covers 24 of the 44 scenarios in `tests/run-live-team.test.ts`.

The rest assert engine internals that no longer exist in the same shape, and each is covered elsewhere:

| Not ported                                          | Why                                                                                    | Covered by                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Workflow registration fields, request reading       | Unchanged by this phase                                                                | `run-live-team.test.ts`, `run-orchestra.test.ts`     |
| Exact brief text for the analyst and the reporter   | The brief is now composed from the revision's assets and ports                         | `run-orchestra.test.ts` (approval note, wired ports) |
| Model option plumbing and alternate-model selection | The engine passes `assignment.model ?? role.model`; the harness has no model inventory | Not covered here; phase 4's live check               |
| `workspace` fields for the writer                   | Same behaviour, different owner (the change handler)                                   | `run-orchestra.test.ts`                              |
| Commit resolution helpers                           | Pure Git helpers, untouched                                                            | `run-live-team.test.ts`                              |
| Waiting time excluded from working time             | The engine ticks uncounted around every question                                       | Not covered here                                     |
