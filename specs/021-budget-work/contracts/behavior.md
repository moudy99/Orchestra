# Budget contract · 021-budget-work

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05c. It does not assert a public T3 API. The authoritative rule for `Budget.visitCount` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | three testers overlap during one test visit | the run pauses for a human and later resumes | the visit counts once and overlapping active time is counted once for the run |
| US2 | the next action would start visit 101 or time is exhausted | a dispatch or fallback is requested | no further work starts and the exhausted allowance is displayed |

**US3 · A precise boundary** — At a starter step or run limit, a new attempt must stop even if a provider was just changed. Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.

**Inputs** — runId, visitId, activeIntervals, visitCount, attemptCount, stepMinutes, runMinutes. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/admit-work.ts` owns the central operation. `src/application/recover.ts` completes the boundary. Rebuild intervals from recorded opens and closes. Reconcile unknown in-flight time rather than granting extra credit. Test just before, exactly at and just after each limit with a fake clock.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
