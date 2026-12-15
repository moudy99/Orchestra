# Evidence · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item                     | Result                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | Created                  | Branched `040-design-orchestrations` from `039-settings-orchestra`, because the designer reuses that branch's library hooks and the composer work of 038.                                                                                                                                                                                                                                                   |
| 2026-12-15 | T001–T004, `designer.ts` | `parseDesignerCommand`, `modelChoices`, `buildDesignerCall` and `parseDesignerCall` in `extension/interface/orchestra/designer.ts`, with 7 `node --test` tests: both commands and their text, a missing and a malformed id, every other command left alone, both calls round-tripping, the 40-model cap and `none reported`, a damaged call refused, and a designer command never satisfying `shouldStart`. |

| 2026-12-15 | T005, the send rule | `designerSend` turns a designer command into a designer call and cancels with "No orchestration with that id. Pick one from the list." when the id names nothing. `orchestraBeforeSend` runs it first through an optional `designer` hook on `SendContext`, so `logic.ts` stays free of imports and the live model list stays where the app can read it. 5 more tests: a normal prompt left alone, add and edit calls parsing back, the three refusals, the designer rule starting no run, and an ordinary first send still starting one. |

## Not observed

- Nothing here has been compiled or rendered. The composer plumbing for P4, P5 and P6 was read from the 0.1.16 sources, not checked by a compiler.
- No designer conversation has been run: `designer.md`, the CLI additions and `orchestra-save` are not written yet.

## Handoff

- **Head**: the commit that carries this file on `040-design-orchestrations`.
- **Proven here**: the 12 pure-rule tests above, and `npm run check` on this branch: 712 tests, 697 passing, the same 15 environmental failures `main` has.
- **Unproven**: everything that talks to T3: the composer picker, the call message in a thread, and the save question.
- **Next step, in this order**: T006 waits on the owner's word about what `orchestraSlash` fills; then `extension/designer.md`, then the CLI additions, then `orchestra-save` and its tests, then the patch rows and the payload entries.
- **Pending on the owner**: nothing yet. This phase's Windows run comes after 038 and 039 merge.
