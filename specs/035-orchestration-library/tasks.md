# Tasks · Durable orchestration library and the document additions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Data](data-model.md) · [Contract](contracts/behavior.md)

## Setup

- [x] T001 Read the 2.0 plan, issue #55, the closed sub-issues #57 and #58, AGENTS.md and CONTRIBUTING.md. Record the baseline in [progress.md](progress.md) and branch `035-orchestration-library` from `origin/main` at 3c97307.
- [x] T002 Record the phase 0 spike as **not observed**. S1 to S4 need the owner's T3 Code 0.1.16 and real agent turns, so no result is claimed.

## US10 to US15 · The document

- [x] T003 [US10] In `tests/compile-graph.test.ts` reproduce FR-011. Compile `follow-thread`, `always` and no policy; assert the first digest differs and the last two match.
- [x] T004 [US10] In `src/domain/revision.ts` and `src/adapters/contracts/workflow.ts` add `policy`, default it in the decoder and include it in the execution digest.
- [x] T005 [US11] In `tests/compile-graph.test.ts` reproduce FR-012. Remove, raise and misplace the threshold; assert digest, digest and `invalid-setting`.
- [x] T006 [US11] In `src/domain/revision.ts`, `src/domain/graph.ts` and `src/adapters/migrate-team.ts` add `settings.fixAbove`, its range check, its kind check and `fixAbove: 5` on the migrated score step.
- [x] T007 [US12] In `tests/compile-graph.test.ts` reproduce FR-013. Compile a counted `task` loop, then an uncounted one and a writer on a task step.
- [x] T008 [US12] In `src/domain/graph.ts`, `src/domain/evidence.ts` and `src/adapters/contracts/reports.ts` add the `task` kind, its report payload and its decoder variant.
- [x] T009 [US13] In `tests/compile-graph.test.ts` reproduce FR-014 by removing the requirements step from the starter.
- [x] T010 [US13] In `src/domain/graph-safety.ts` add the requirements gate to `checkGates`.
- [x] T011 [US14] In `src/domain/revision.ts`, `src/adapters/contracts/workflow.ts`, `src/application/preview-assignment.ts`, `src/domain/restart.ts` and `src/adapters/migrate-team.ts` replace the slot shape with `{ instanceId, model, options? }` and convert version 1 on migration.
- [x] T012 [US15] In `tests/decode-reports.test.ts` add the `task` sample to the round-trip and refusal matrix.

## US1 to US9 · The library

- [x] T013 [US1] In `tests/orchestration-library.test.ts` reproduce FR-001 and FR-016: an empty read, a save under the proposed id and a listing.
- [x] T014 [US1] In `src/adapters/contracts/library.ts` and `src/adapters/library/file-store.ts` add the index schema, the recompile-on-read quarantine and the atomic store.
- [x] T015 [US2] In `tests/orchestration-library.test.ts` reproduce FR-002 with two saves from one parent.
- [x] T016 [US2] In `src/adapters/library/file-store.ts` compare the stored version inside `replace` and refuse a mismatch.
- [x] T017 [US3] In `tests/orchestration-library.test.ts` reproduce FR-003 for a redirected folder and a linked index.
- [x] T018 [US3] In `src/adapters/library/io.ts` walk every path component and refuse a link.
- [x] T019 [US8] In `tests/orchestration-library.test.ts` reproduce FR-008's limits: over 1 MiB, relative, missing.
- [x] T020 [US8] In `src/adapters/library/cli.ts` bound the read by size, absoluteness and file type before parsing.
- [x] T021 [US4] In `tests/orchestration-library.test.ts` reproduce FR-005 by rewriting a stored digest.
- [x] T022 [US4] In `src/adapters/contracts/library.ts` and `src/application/library.ts` compute damage on read, list it and stop `readRevision` from returning a damaged revision.
- [x] T023 [US5] In `tests/orchestration-library.test.ts` reproduce FR-008's graph diagnostics: an uncounted return, a step with no exit, a skipped approval.
- [x] T024 [US5] In `src/adapters/library/cli.ts` run the decoder, the compiler and the shared scan and print each diagnostic's path and message.
- [x] T025 [US6] In `tests/orchestration-library.test.ts` reproduce the credential refusal and assert the output never repeats the string.
- [x] T026 [US6] In `src/application/scan-credentials.ts` move the scan out of `exchange-workflow.ts` into one validator used by both surfaces.
- [x] T027 [US7] In `tests/orchestration-library.test.ts` reproduce FR-009 and FR-010: one built folder, one bare folder, one missing folder.
- [x] T028 [US7] In `src/application/library-snapshot.ts` and `src/adapters/library/publish.ts` project and publish the snapshot behind its schema and the interface marker.
- [x] T029 [US9] In `tests/orchestration-library.test.ts` reproduce FR-016: seed twice and compare with version 1.
- [x] T030 [US9] In `scripts/build-team.ts` write `templates/full-team.v2.json` with its `--check` guard, and let `seed` read it.

## CLI surface

- [x] T031 In `src/adapters/library/cli.ts` implement `list`, `show`, `check`, `propose`, `seed`, `duplicate`, `archive`, `restore`, `rename`, `publish` and `models` with exit codes 0, 1 and 2.
- [x] T032 In `extension/bin/orchestra-lib.ts` and `extension/orchestra-lib.cmd` resolve the library root, the interface folders and the starter document, and print JSON.
- [x] T033 In `tests/orchestration-library.test.ts` cover a proposal that writes a file and never touches the library, and the usage errors.

## Verification

- [x] T034 Run `npm run format`, `npm run check` and `npm run demo`. Record the result, including the two pre-existing git worktree suites.
- [x] T035 Run a local review subagent on the diff and resolve its findings. An independent reviewer read the whole diff on a clean clone and wrote probes for its first findings; all thirteen findings are resolved or answered in [progress.md](progress.md). The branch is still unpushed, so the Git identity and trailer rules are unverified until it is pushed.
- [x] T036 Update [the register](../README.md) and [the handoff](../../docs/HANDOFF.md).

## Open

- [ ] T037 Phase 0's S1 to S4 on the owner's T3 Code 0.1.16, recorded as observed rows. Blocks the live read of `library.json` from the interface, not this code.
- [ ] T038 Package `lib/full-team.v2.json` and `bin/orchestra-lib.cjs` in the payload. That is phase 4 (spec 037).
