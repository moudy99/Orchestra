# Evidence · Composer and run surfaces

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item       | Result                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-15 | Created    | Split out of `037-install-orchestrations` by the owner's decision: phase 4 ships the installer and the patch-table mechanism with rows P1 and P2; this phase adds the components and the rows that insert them.                                                                                                                                                                                              |
| 2026-12-15 | `logic.ts` | Written and tested with `node --test`: the call format builds and parses back, a changed request line, a second marker or a second call line is refused, the synchronous SHA-256 matches `node:crypto` on empty, ASCII, emoji and 64 KiB input, the ticket form, the `shouldStart` table, `pickRun`, `noticesOf`, `currentNode`, the snapshot schema and the automatic approval rule. 14 tests, all passing. |

## Not observed

- No `.tsx` file has been compiled or rendered here: the interface build needs the owner's machine, where vite is not limited to this box's memory. Everything the PR claims is either a `node --test` result or a fixture run against a real T3 Code 0.1.16 checkout; nothing in the PR is a claim that the UI compiles.
