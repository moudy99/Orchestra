# Evidence · Settings → Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item                    | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | Created                 | Split from phase 6 of the 2.0 plan, branched from `038-composer-orchestra` because it reuses that phase's state hooks, `ModelBadge`, `AgentLineup` and `useLibrary`.                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-15 | `logic.ts` for settings | `visibleOrchestrations` hides archived and damaged entries, `defaultStatus` falls back to the starter when the saved default is archived, damaged or gone, `routeRows` carries agent names and outcome edges, `limitsRows` sorts limits and budgets, `historyOf` keeps one orchestration's runs newest first, and `editCommand` writes `/edit-orch <id>`. 6 tests in `tests/orchestra-settings-logic.test.ts`. The snapshot schema now reads `route`, `limits`, `budgets` and `updatedAt` when they are present. |

## Not observed

- No `.tsx` here has been compiled or rendered: the interface build needs the owner's machine.
- The T3 call that sets a new draft's prompt is not found yet, so the header action's behaviour is not settled.
