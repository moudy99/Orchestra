# Tasks · A run that ends when its thread stops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 `orchestra-run stop` with tests (`journal.ts`, `conduct.ts`, `view.ts`, `orchestra-run.ts`, `tests/conduct-thread.test.ts`).
- [x] T002 The automatic stop of an orphaned run, with tests (`logic.ts`, `runs.ts`, `useOrchestraDelete.ts`, `useOrphanedRun.ts`, `tests/orchestra-ui-logic.test.ts`).
- [x] T003 The menu rebuilt, the off state and the model name cut short (`OrchestraSwitch.tsx`, `OrchestraMenuRun.tsx`, `AgentLineup.tsx`).
- [x] T004 The installer's logo, wordmark and animation, with tests (`setup-art.ts`, `setup-ui.ts`, `tests/installer-art.test.ts`).
- [x] T005 Set the version to 3.2.1 and describe the stop in the README.
- [x] T006 Review, PR, merge and release 3.2.1.
- [x] T007 The designer lists every ready model and asks for one confirmation, with a test (`designer.ts`, `designer.md`, `tests/orchestra-designer-logic.test.ts`).
- [x] T008 The effort per agent, with tests (`logic.ts`, `state.ts`, `AgentModelPicker.tsx` with T3's `ComposerEffortColumn` and `describeComposerEffort`, `instruct.ts`, `journal.ts`, `tests/orchestra-before-send.test.ts`, `tests/conduct-thread.test.ts`).
- [x] T009 The switch at the bottom left with the singing logo, an orchestration choice turns Orchestra on (`SingingLogo.tsx`, `OrchestraSwitch.tsx`).
- [x] T010 Names of 1 to 50 characters, with a test (`cli.ts`, `designer.md`, `tests/orchestration-library.test.ts`, `tests/orchestra-save.test.ts`).
- [x] T011 The call's line for a model that cannot conduct, with a test (`logic.ts`, `conduct.md`, `tests/orchestra-ui-logic.test.ts`).
- [x] T013 The menu opens as a dialog in the middle of the screen (`OrchestraSwitch.tsx`).
- [x] T014 The agent divider in the thread, with a test (`OrchestraAgentDivider.tsx`, `logic.ts`, `patches.mjs` P13, `tests/orchestra-ui-logic.test.ts`).
- [x] T012 A real run on the dev build with a composer model that can run commands.
