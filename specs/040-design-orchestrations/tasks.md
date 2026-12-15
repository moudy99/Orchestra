# Tasks · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 Read phase 7 of the 2.0 plan and the composer's slash-command plumbing in T3 Code 0.1.16 (`composer-logic.ts`, `useComposerMenuItems.ts`, `ChatComposer.onSelectComposerItem`).
- [x] T002 `parseDesignerCommand`: `/add-orch`, `/add-orch text`, `/edit-orch <id> text`, a missing id, a malformed id, and every other command returning `null`.
- [x] T003 `buildDesignerCall` and `parseDesignerCall` as a round trip, with only ready models listed, at most 40, and `none reported` when there are none.
- [x] T004 A designer command never satisfies `shouldStart`, even with Orchestra on.
- [x] T005 `orchestraBeforeSend` gains the designer rule before `shouldStart`: a designer command becomes a designer call, and a bad id cancels with "No orchestration with that id. Pick one from the list."
- [~] T006 `orchestraSlash` handles `/add-orch` and `/edit-orch`, including the picker for an edit, and leaves every other command alone.
- [ ] T007 `extension/designer.md`, shipped in the payload, with the six numbered steps and the rules the designer must follow.
- [ ] T008 `orchestra-lib check` prints `summary`, `show` takes an optional `--revision`, and `drafts clean` removes drafts older than 7 days.
- [ ] T009 `orchestra-save` in `src/adapters/t3/save.ts`: re-hash the proposal, repeat decode, compile and the credential scan, ask `save-<attempt>` in the app, and save only on a person's answer for that attempt, hash, id and parent.
- [ ] T010 The generated `orchestration.schema.md`, written by `scripts/package-extension.ts`, with a test that fails when a kind or permission is missing.
- [ ] T011 Patch rows P4, P5 and P6 with fixtures, and the payload entries for `designer.md` and `orchestration.schema.md`.
- [ ] T012 Record what the owner must run on Windows and the four live checks from the plan.
- [~] T006 stays open on purpose. `orchestraSlash` from 038 already answers both commands, but it fills the composer with a prose prompt ("Create an orchestration for the following work...") rather than the bare `/add-orch ` this phase's design calls for. Changing what the user sees there rewrites 038's proven behaviour, so it waits for the owner's word rather than being changed quietly.
