# EditorDraft contract · 040-recover-drafts

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11b. It does not assert a public T3 API. The authoritative rule for `EditorDraft.generation` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a save for edit 7 is in flight | I make edit 8, receive the earlier reply and reload | edit 8 remains dirty and can be restored or discarded explicitly |
| US2 | a second window published a new parent while I was editing | I return using Back and try to publish | a comparison preserves both versions and offers reapplication or a separate copy |

**US3 · Stale save responses** — An older save failure received after a successful newer save must not make the current draft dirty again. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

**Inputs** — projectId, actorId, workflowId, parentRevision, generation, document, selectedId. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/recover-draft.ts` owns the central operation. `src/presentation/designer/Preview.tsx` completes the boundary. Run the shared compiler with synthetic successes, refusals, loops and join delays. Show paths and exhaustion reasons. Test recovery after refresh, failed persistence and a stale parent.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
