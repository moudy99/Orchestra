# Submission contract · 042-capture-request

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W12a. It does not assert a public T3 API. The authoritative rule for `Submission.draftGeneration` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | Orchestra is ready with approved inputs | I send twice during a lost response | one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance |
| US2 | a model is unavailable or the user switches threads during preflight | the stale confirmation arrives | no work starts against the wrong project and unsent edits remain recoverable |

**US3 · Composition keys** — Composing text or creating a newline must not submit work. Only a deliberate Send may claim the draft. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

**Inputs** — projectId, threadId, workflowRevision, draftGeneration, requestId, attachmentRefs, consentRef. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/submit.ts` owns the central operation. `src/adapters/t3/surface.ts` completes the boundary. Verify exclusive send handling. Disable Orchestra submission if the host cannot claim the send once. Compare Off mode, IME, double Enter, edited text, changed thread and rejected start.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
