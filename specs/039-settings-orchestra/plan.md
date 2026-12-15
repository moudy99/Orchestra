# Design · Settings → Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Decisions

1. **One page, two sections.** The switch and the default are device preferences, so they sit in their own section and say so; the list is the library and reads from `/orchestra/library.json` through the same `useLibrary` hook the composer uses, so the two never disagree about what exists.
2. **The default falls back, it does not break.** When the saved default is archived, damaged or gone, the row says which orchestration is used instead and the composer picks the starter. `defaultStatus` decides that in `logic.ts`, where it is tested.
3. **The route is a list, not a diagram.** `routeRows` gives each node its label, its agents by name and its outcome edges, so the route tab reads as an ordered list on a narrow settings column.
4. **History is filtered from the live runs, not stored.** `historyOf` keeps the runs tagged with this orchestration, newest first, and optionally one revision.
5. **Create is a command, not a page.** The header action puts `/add-orch ` in a new thread's composer; if no supported way to set a draft's prompt exists, it copies the command and says so.

## Not observed

- The interface cannot be built in this environment: the T3 Code web build is killed for memory on a 1 GB box. Every `.tsx` here is proved on the owner's Windows machine before merge.
- Which T3 call sets a draft's prompt is not confirmed yet; T001 finds it.
