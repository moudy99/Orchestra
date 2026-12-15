# Design · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The four pieces

1. **The command** · `parseDesignerCommand` reads `/add-orch [text]` and `/edit-orch <id> [text]`. A missing or malformed id is refused with one fixed sentence. Every other slash command returns `null`, so T3's own commands are untouched.
2. **The call message** · `buildDesignerCall` writes the visible message the thread agent reads: a title, the user's words, then one `orchestra-design v1` line carrying the action, the orchestration and revision for an edit, the thread, the library generation, the ready models and the path to `designer.md`. `parseDesignerCall` is its round-trip twin for the tests and for `designer.md`'s own reading.
3. **The instructions** · `extension/designer.md`, shipped in the payload: read the call, interview, draft into `data\drafts`, `check` until it passes, propose in plain words, ask, then `orchestra-lib propose`.
4. **The save** · `orchestra-lib propose` starts `orchestra-save`, which shows the compiler's summary as a question in the app and saves only on a person's answer bound to that proposal.

## Files

| Path                                        | What it holds                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `extension/interface/orchestra/designer.ts` | The pure rules: the command parser, the model list, the call builder and the call parser |
| `extension/interface/orchestra/logic.ts`    | `orchestraBeforeSend` gains the designer rule before `shouldStart`                       |
| `extension/designer.md`                     | The thread agent's instructions                                                          |
| `src/adapters/t3/save.ts`                   | The `orchestra-save` workflow                                                            |
| `src/adapters/library/cli.ts`               | `check` gains `summary`, `show` takes an optional `--revision`, `drafts clean`           |

## Order

The pure rules and their tests first, because they are the only part that can be proven without the owner's machine. Then `designer.md`, then the CLI additions, then the workflow and its patch rows.

## What only the owner's machine can prove

Every `.tsx` and the whole interface build. This phase adds no new component beyond the composer's picker, but the picker, the call divider and the save notice all need his Windows build to be seen.
