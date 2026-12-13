# ReviewRound contract · 031-review-revisions

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W09a. It does not assert a public T3 API. The authoritative rule for `ReviewRound.rechecks` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | H1 has R1 scored 8 and R2 scored 5 | the team fixes R1 in H2 | one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing |
| US2 | the H2 reviewer omits the R1 recheck or replays H1 clearance | the team requests testing | no test group starts and the missing recheck is named |

**US3 · Earlier fix regression** — A new finding that reopens an earlier defect must retain its prior attempts and evidence rather than silently clearing that defect. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

**Inputs** — baseline, head, priorAcceptedIds, findings, rechecks, scoreArtifactId, roundId. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/review-revision.ts` owns the central operation. `tests/support/review-route.ts` completes the boundary. Simulate a renamed unresolved finding, an exhausted limit and a quota fallback. Compare correction count, required IDs, model attribution and next cursor before and after replay.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
