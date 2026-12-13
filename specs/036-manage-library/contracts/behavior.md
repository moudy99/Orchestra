# LibraryEntry contract · 036-manage-library

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11a. It does not assert a public T3 API. The authoritative rule for `LibraryEntry.normalizedName` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the built-in Full Team and a private copy exist | I rename the copy, archive it and restore it | the picker lists one restored copy with the same identity and old runs show their original names |
| US2 | another editor publishes first or a trimmed name collides | I save the stale draft | the current revision survives and I can compare changes or save a separate copy |

**US3 · Restore conflicts** — Restoring an archived team must never replace a newer workflow with the same normalized name. Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.

**Inputs** — projectId, workflowId, name, normalizedName, currentRevision, archived, expectedParent. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/library.ts` owns the central operation. `src/presentation/designer/Library.tsx` completes the boundary. Provide search, active and archived lists, compare and copy actions. Show affected drafts and runs. Test two windows, long names, refresh and Back with a fake client.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
