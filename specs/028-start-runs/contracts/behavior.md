# EditorDraft, Contribution and Submission contract · 028-start-runs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11b–W12a. It does not assert a public T3 API. The authoritative rules for `EditorDraft.generation`, `Contribution.surfaceId` and `Submission.draftGeneration` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a save for edit 7 is in flight | I make edit 8, receive the earlier reply and reload | edit 8 remains dirty and can be restored or discarded explicitly |
| US2 | a second window published a new parent while I was editing | I return using Back and try to publish | a comparison preserves both versions and offers reapplication or a separate copy |
| US4 | an existing thread contains text, attachments and a chosen model | I open Orchestra, choose Full Team or create a flow, then switch it off | one action is present and the original text, focus, attachments and model survive |
| US5 | the host build changes or registration is unsupported | I reopen an existing and a new thread | ordinary chat still works and no alternate frontend is installed |
| US7 | Orchestra is ready with approved inputs | I send twice during a lost response | one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance |
| US8 | a model is unavailable or the user switches threads during preflight | the stale confirmation arrives | no work starts against the wrong project and unsent edits remain recoverable |

**US3 · Stale save responses** — FR-004. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

**US6 · Project switch** — FR-008. Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

**US9 · Composition keys** — FR-012. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/recover-draft.ts` owns recovery and `src/presentation/designer/Preview.tsx` completes it. `src/presentation/composer/OrchestraAction.tsx` owns Contribution and `FlowPicker.tsx` completes it. `src/application/submit.ts` owns Submission and `src/adapters/t3/surface.ts` completes it. Each step is in the [plan](../plan.md).

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
