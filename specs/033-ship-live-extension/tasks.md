# Tasks · Ship the live Full Team extension for Windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

- [x] T001 Record the 0.1.16 host findings in `progress.md` and the decisions in `plan.md`, and check the predecessors. The 001 research page is updated by its own PR after this one, because one PR carries one spec.
- [x] T002 Prove on the real host that a workflow file can import Orchestra code from outside the workflows folder, without running an agent.

## US1 · Run the Full Team on a real project

- [x] T003 [US1] `src/adapters/t3/runtime.ts`, `briefs.ts`: host types, briefs and result schemas (FR-003, FR-012).
- [x] T004 [US1] `src/adapters/t3/stages.ts`, `full-team.ts`: one event per step, routed by `decide` (FR-003, FR-006, FR-007).
- [x] T005 [US1] `tests/run-live-team.test.ts`: clean route, review correction, bug correction, limits, model fallback and stable journal keys against a fake host.
- [x] T006 [US1] `src/adapters/t3/requests.ts`, `extension/start.cmd`: start by ticket and request file (FR-001).

## US2 · Stay in control of the scope

- [x] T007 [US2] Scope question bound to the requirements digest, with approve, revise and stop (FR-002).
- [x] T008 [US2] Tests for revise, stop and timeout before any agent work.

## US3 · Trust what the team reports

- [x] T009 [US3] `src/adapters/git/head.ts`: resolve the starting commit and the branch tip with Git and refuse unsafe ref names (FR-004).
- [x] T010 [US3] Retry once, then ask retry or stop. End the run at a correction limit (FR-005, FR-006).
- [x] T011 [US3] Mark approved requirements as approved in every later brief and keep status wording out of the analyst's text.
- [x] T012 [US3] Worktree mode for the implementer and testers when a base branch is given (FR-008).

## US4 · Install and remove with one file

- [x] T013 [US4] `scripts/setup-host.ts`: Windows implementation of the install and uninstall ports (FR-009, FR-010).
- [x] T014 [US4] `tests/install-extension.test.ts`: install, reinstall, unsupported version, changed payload, foreign workflow file, uninstall with and without data, active runs and the lock.
- [x] T015 [US4] `scripts/setup.ts`, `scripts/package-extension.ts`: command line, payload manifest and the single executable.
- [x] T016 [US4] Install, status, uninstall and reinstall on the owner's T3 Code 0.1.16 and compare T3's files.

## US5 · Start from an Orchestra button

- [x] T017 [US5] `extension/entry.md`: analyst instructions that end by starting the run and handing the scope question to the user (FR-012).
- [x] T018 [US5] `extension/interface/OrchestraButton.tsx`, `build.mjs`: add the button by anchors and build from the matching tag (FR-011).
- [ ] T019 [US5] Press the button in T3 Code after the owner trusts the built interface. Open: only the owner can choose Trust and Use.

## Evidence and release

- [x] T020 Run real runs on the throwaway repository and record each result, including failures, in `progress.md` (SC-002).
- [x] T021 Run `npm run check`, `npm run demo`, the build and the prerequisite script. Run the local review before each push.
- [x] T023 Resolve the local review: approval from the app only, questions that show their text, Git checks on the run branch, no second writer, time limit, dropped rejected results, installer lock, redirect and ownership checks, and the button built by default.
- [x] T022 Publish release 1 with the installer and its SHA-256 after the PR merges.
