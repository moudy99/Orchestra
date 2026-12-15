# Tasks · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 Read phase 7 of the 2.0 plan and the composer's slash-command plumbing in T3 Code 0.1.16 (`composer-logic.ts`, `useComposerMenuItems.ts`, `ChatComposer.onSelectComposerItem`).
- [x] T002 `parseDesignerCommand`: `/add-orch`, `/add-orch text`, `/edit-orch <id> text`, a missing id, a malformed id, and every other command returning `null`.
- [x] T003 `buildDesignerCall` and `parseDesignerCall` as a round trip, with only ready models listed, at most 40, and `none reported` when there are none.
- [x] T004 A designer command never satisfies `shouldStart`, even with Orchestra on.
- [x] T005 `orchestraBeforeSend` gains the designer rule before `shouldStart`: a designer command becomes a designer call, and a bad id cancels with "No orchestration with that id. Pick one from the list."
- [x] T006 Dropped `orchestraSlash`. T3 Code sends an unknown slash command such as `/add-orch` as plain text, so the before-send rule from T005 already turns it into a designer call. Nothing called `orchestraSlash` after the menu patch was removed, so it and its test are gone.
- [x] T007 `extension/designer.md`, shipped in the payload, with the six numbered steps and the rules the designer must follow.
- [x] T008 `check` already prints `summary` and `show` already takes `--revision`. `drafts clean` is dropped: drafts are small files the designer overwrites by id, and nothing reads old ones.
- [x] T009 `orchestra-save` in `src/adapters/t3/save.ts`, with the library side in `src/adapters/library/proposals.ts`: re-hash the proposal, repeat decode, compile and the credential scan, ask `save-<attempt>` in the app, and save only on a person's answer, for that attempt and digest, with the id, name and parent the question showed.
- [x] T010 Dropped the generated `orchestration.schema.md`. The designer starts from a working document (`show <id>` or `show full-team`) and `check` names the path of every problem, which is the same contract without a second copy of the schema to keep in step.
- [x] T011 Dropped patch rows P4, P5 and P6 for the same reason as T006. Payload entries added for `designer.md`, `designer.ts`, `start-save.cmd` and `bin/orchestra-save.mjs`, and the installer registers `orchestra-save.ts` beside `orchestra.ts`.
- [ ] T012 Record what the owner must run on Windows and the four live checks from the plan.
