# Handoff contract · 011-scope-handoffs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W03b. It does not assert a public T3 API. The authoritative rule for `Handoff.artifactIds` is in the data model.

| Case | Precondition                                                             | Action                               | Expected observation                                                            |
| ---- | ------------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------- |
| US1  | a correction includes R1 scored 8 and advisory R2 scored 5               | Planner requests its assigned inputs | only R1 is required work and the shared scope digest matches the approved draft |
| US2  | a permitted filename points outside the run or the parent digest changed | the specialist requests it           | zero external bytes are returned and the run identifies the broken reference    |

**US3 · Revoked access** — Changing an allowed destination must trigger a new permission decision even when the input reports have not changed. Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.

**Inputs** — projectId, runId, assignmentId, grantId, artifactIds, parentDigests, destination. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/artifacts/read.ts` owns the central operation. `src/application/read-handoff.ts` completes the boundary. Recheck grants at read time. Return all verified inputs together or a typed denial. Treat report instructions as quoted evidence. Record only IDs and safe refusal reasons.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
