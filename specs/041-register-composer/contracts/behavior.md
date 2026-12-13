# Contribution contract · 041-register-composer

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W12a. It does not assert a public T3 API. The authoritative rule for `Contribution.surfaceId` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | an existing thread contains text, attachments and a chosen model | I open Orchestra, choose Full Team or create a flow, then switch it off | one action is present and the original text, focus, attachments and model survive |
| US2 | the host build changes or registration is unsupported | I reopen an existing and a new thread | ordinary chat still works and no alternate frontend is installed |

**US3 · Project switch** — Opting into Orchestra for one thread must not silently activate it in another project or intercept ordinary chat there. Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

**Inputs** — desktopBuild, serverBuild, projectId, threadId, surfaceId, registered, disposeHandle. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/composer/OrchestraAction.tsx` owns the central operation. `src/presentation/composer/FlowPicker.tsx` completes the boundary. Offer the starter, recent revisions, search and Create. Return to the original thread and restore focus on dismissal. Verify no duplicate action after restart or removal.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
