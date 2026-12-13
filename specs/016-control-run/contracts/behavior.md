# Barrier contract · 016-control-run

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04c. It does not assert a public T3 API. The authoritative rule for `Barrier.mode` is in the data model.

| Case | Precondition              | Action                                         | Expected observation                                                                  |
| ---- | ------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| US1  | two testers are active    | the owner pauses and resumes after they settle | completed evidence is retained and only missing eligible work resumes                 |
| US2  | a writer is still running | cancellation races a late success and a resume | no new work is scheduled and cancellation completes only after effects are reconciled |

**US3 · Stop takes precedence** — A pending cancellation takes priority over a concurrent resume. An unsettled writer remains visible until its outcome is known. Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.

**Inputs** — runId, version, actorId, requestId, mode, unsettledKeys, resumed. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/control.ts` owns the central operation. `src/application/recover.ts` completes the boundary. Reconstruct unsettled operations after restart. Preserve late evidence without advancing cancelled runs. Keep an uncertain writer visible until its effect is accounted for.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
