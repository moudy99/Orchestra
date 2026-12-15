# Evidence · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item                     | Result                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | Created                  | Branched `040-design-orchestrations` from `039-settings-orchestra`, because the designer reuses that branch's library hooks and the composer work of 038.                                                                                                                                                                                                                                                   |
| 2026-12-15 | T001–T004, `designer.ts` | `parseDesignerCommand`, `modelChoices`, `buildDesignerCall` and `parseDesignerCall` in `extension/interface/orchestra/designer.ts`, with 7 `node --test` tests: both commands and their text, a missing and a malformed id, every other command left alone, both calls round-tripping, the 40-model cap and `none reported`, a damaged call refused, and a designer command never satisfying `shouldStart`. |

| 2026-12-15 | T005, the send rule | `designerSend` turns a designer command into a designer call and cancels with "No orchestration with that id. Pick one from the list." when the id names nothing. `orchestraBeforeSend` runs it first through an optional `designer` hook on `SendContext`, so `logic.ts` stays free of imports and the live model list stays where the app can read it. 5 more tests: a normal prompt left alone, add and edit calls parsing back, the three refusals, the designer rule starting no run, and an ordinary first send still starting one. |

| 2026-12-15 | Rebuilt on 038 | The 039 branch was closed, so the two designer commits were replayed on `main` after #72 merged. `designer.ts` was missing from the payload and is now listed. |
| 2026-12-15 | Composer wiring | `useOrchestraSend` passes the designer rule with the ready models (`instance/model` for every enabled, available provider), a library token (a hash of every `id@revision` in the snapshot) and `designer.md` beside `call.md`. A refused designer command now cancels without replacing what the person typed. |
| 2026-12-15 | T006–T011 | `designer.md`; `orchestra-save` in `src/adapters/t3/save.ts` with `proposals.ts`; `start-save.cmd` and `startSave` in `orchestra-lib`; the bundled `bin/orchestra-save.mjs`; the `orchestra-save.ts` shim and the `data\drafts` folder at install; save runs grouped as "Designer saves" in the Orchestra window's Runs tab. 5 new tests: create under the proposed id and replay, an edit on its parent and a stale parent refused, a proposal changed after filing or showing refused, the workflow saving only on a person's app answer, and the save group. |
| 2026-12-15 | Checks | `npm run check`: 727 tests, 723 passing, 3 skipped, 1 failing before the install fixture gained the save bundle, then 0 failing. T3 Code 0.1.16 `tsc` with every patch and this interface: 0 errors. |

| 2026-12-15 | Local review | No way to save without a person's app click was found. Fixed: every name in the Save question is escaped and a proposal name may not hold control characters, so an agent cannot forge a table row or a line; an edit whose name differs from the orchestration it changes is refused at save (`name-mismatch`); the question now lists fallback models, per-step model overrides, every way out of each step and the limits; a build without the save workflow removes the save shim an earlier build left, so the next install is not refused as foreign; `/add-orch` followed by a new line counts, a `---` line in the text cannot split the call, and the refusal toast uses the designer's own text. 4 more tests. |
| 2026-12-15 | Security note | The Save click guards the designer path only. A thread agent with file access can still run the existing `orchestra-lib rename`, `archive` and `duplicate` commands, which are reversible, or write under `data\` directly. The thread's mode governs that, as it does for any file. |

## Not observed

- No designer conversation has run on T3 Code yet, and the save question has not been answered in the app.
- `Effect.promise` inside a T3 workflow and `t3 workflow start orchestra-save` from `orchestra-lib` are read from the APIs, not observed.

## Handoff

- **Proven here**: the pure rules, the save workflow against a fake runtime, the library side against real files, and the compile of the whole interface on T3 Code 0.1.16.
- **Next step**: T012 on the owner's machine. Install this build, run `orchestra-lib propose` on a checked draft, answer Save under Runs › Designer saves, and see the orchestration in Definitions. Then one `/add-orch` conversation in the throwaway repository.
