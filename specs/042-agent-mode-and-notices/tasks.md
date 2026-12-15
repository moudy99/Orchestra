# Tasks · Agent mode, main-thread notices and per-thread switch (2.0.1)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 Read-only agents follow the thread's mode (`tests/run-orchestra.test.ts`).
- [x] T002 Git fingerprint around read-only steps, held on change (`tests/run-orchestra.test.ts`, `tests/run-live-team.test.ts` on a real repository).
- [x] T003 The mode line in the call and in `call.md`, with a request template (`tests/orchestra-ui-logic.test.ts`).
- [x] T004 Agent approvals and questions in the main thread, with inline Approve and Decline (`agentWaits` and notice tests in `tests/orchestra-ui-logic.test.ts`, and the T3 0.1.16 type check).
- [x] T005 Notices under the call message, in the lane, with retries merged and a stopped run linked to its failed agent.
- [x] T006 Per-thread switch.
- [x] T007 Runs titled by their thread in the Orchestra window.
- [x] T008 The 2.0.0 shim upgrades in place (`tests/install-extension.test.ts`). The dev install over 2.0.0 on the owner's machine is recorded.
- [x] T009 Live runs in `C:\Repos\orchestra-trial` on a dev build, across the available models.
- [x] T010 Version 2.0.1, review, PR, merge, release with the owner's authorization, and install from npm.
