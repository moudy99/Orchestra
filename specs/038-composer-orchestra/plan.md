# Design · Composer and run surfaces

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Decisions

1. **Every patch is a row in one table.** `extension/interface/patches.mjs` already carries numbered rows with exact-once anchors; this phase adds one row per insertion, so a T3 Code release that moves an anchor fails the build and names the row.
2. **The switch is a component, not a patch.** Only the import, the slot and the hook are patched; the behaviour lives in `apps/web/src/components/orchestra/`.
3. **The run is found by its subject, not by a global store.** The interface reads the thread's run through `workflows.about({ subject: threadId })`, as the plan describes, and falls back to the `ticket:` tag when the thread id is not known at send time.
4. **Notices are drawn, not written into the thread.** T3 offers no display-only message, so the interface renders them from the run's steps.

## Not observed

- The interface cannot be built in this environment: the T3 Code web build is killed for memory on a 1 GB box. Every change here is proved on the owner's Windows machine with `--t3 0.1.16` before merge.
