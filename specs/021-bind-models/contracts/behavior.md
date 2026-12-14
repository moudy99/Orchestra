# Model binding contract · 021-bind-models

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05c, W06a and W06b. It does not assert a public T3 API. The authoritative rules for `Budget.visitCount`, `Binding.skillDigests` and `Fallback.reason` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | three testers overlap during one test visit | the run pauses for a human and later resumes | the visit counts once and overlapping active time is counted once for the run |
| US2 | the next action would start visit 101 or time is exhausted | a dispatch or fallback is requested | no further work starts and the exhausted allowance is displayed |
| US4 | Staff has different assignments for scoring and validation | the owner selects separate models and ordered skills | each assignment displays its own effective model, prompt source and allowed tools |
| US5 | the host cannot deliver the system prompt or a skill requests a forbidden tool | the role is checked | the unmet capability is visible and no project context is sent |
| US7 | the primary is out of quota and the first alternate resolves to the same binding | a second distinct authorized model is available | one new attempt receives the same approved input digests and the change is attributed |
| US8 | the primary was denied a tool or its write is uncertain | a fallback is considered | no alternate receives data and the run shows the precise recovery action |

**US3 · A precise boundary** — At a starter step or run limit a new attempt stops, even right after a provider change. Check one millisecond before, at and after 30 active step minutes and 240 active run minutes, with simultaneous testers and a human wait.

**US6 · Step isolation** — Changing the validation assignment leaves the scoring assignment and both tool sets unchanged. Reordered validation skills keep the scoring digest fixed. A missing system channel is rejected.

**US9 · Exhausted alternatives** — With A, duplicate A, denied B and usable C, confirmed refusal of C leaves two distinct attempts, no send to B or a prior pair, and a visible capacity reason. Attempt history survives the provider change.

**Inputs** — The fields of Budget, Binding and Fallback. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/admit-work.ts` with `src/application/recover.ts` for the budget, `src/domain/binding.ts` with `src/application/preflight.ts` for bindings, and `src/domain/binding.ts` with `src/application/dispatch.ts` for fallback.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
