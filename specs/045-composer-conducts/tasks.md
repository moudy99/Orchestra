# Tasks · The Orchestra button starts the conductor (3.0, part 2)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 The interface build and the installer's readiness check use `conduct.md` (`tests/install-extension.test.ts`, `tests/orchestra-before-send.test.ts`, `tests/orchestra-ui-logic.test.ts`).
- [x] T002 The payload ships the conductor and drops the 2.0 run engine (`tests/payload-coverage.test.ts`).
- [x] T003 A 3.0 build removes the run workflow a 2.0 build left and keeps the save workflow (`tests/install-extension.test.ts`).
- [x] T004 The analyst's commit rule and the Retry wording (`tests/conduct-thread.test.ts`).
- [x] T005 Dev install of `3.0.0-dev.1` on the owner's machine, over 2.0.2.
- [x] T006 Live check: a call in the composer's format, naming an existing thread, is conducted from the installed files. A send from the button itself is left for the owner.
- [x] T007 Review, PR and merge.
