# FinalIndex contract · 033-finalize-run

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W09b. It does not assert a public T3 API. The authoritative rule for `FinalIndex.artifacts` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the latest approved criteria all have verified H3 evidence | the Reporter submits a summary | one final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation |
| US2 | a required report was removed or an accepted issue lacks affirmative recheck evidence | the Reporter asks to complete | completion pauses without a false success and identifies the missing proof |

**US3 · Historical integrity** — Removing evidence after completion must show that it is unavailable without changing the historical terminal decision. Remove a verified report after completion, reload and compare terminal event count, missing reference and absence of any automatic replacement.

**Inputs** — runId, scopeDigest, head, criterionOutcomes, artifacts, issues, usage, limitations. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/finalize.ts` owns the central operation. `src/adapters/artifacts/final-report.ts` completes the boundary. Build safe references with unknown cost explicitly represented. Reopen corrupted and missing artifacts as unavailable after completion without rewriting history.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
