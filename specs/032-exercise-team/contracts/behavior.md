# Journey contract · 032-exercise-team

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W09b. It does not assert a public T3 API. The authoritative rule for `Journey.groupIds` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | H2 passed review and three testers are required | two testers report one valid bug and one reports a baseline issue | one correction produces H3, fresh review and three new reports at H3 before finalization |
| US2 | one tester is missing, an old H2 result arrives or Staff remains uncertain | the other roles claim success | no terminal success appears and the unresolved evidence is named |

**US3 · One tester is sufficient when selected** — A saved team requiring one tester must complete its join with that tester. A three-tester run must still require its original three members. Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

**Inputs** — snapshotId, criteria, commitChain, groupIds, issueLedger, reviewCount, qaCount. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/full-team.ts` owns the central operation. `tests/support/rename-journey.ts` completes the boundary. Drive H0 to H3 with one review fix and one QA fix. Repeat with one tester, lost acknowledgement, out-of-order results and restart. Assert three commits, two charged rounds and one finalization request.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
