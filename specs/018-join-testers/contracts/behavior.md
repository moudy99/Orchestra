# TestGroup contract · 018-join-testers

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05b. It does not assert a public T3 API. The authoritative rule for `TestGroup.requiredAssignments` is in the data model.

| Case | Precondition                                     | Action                                                                     | Expected observation                                                       |
| ---- | ------------------------------------------------ | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| US1  | Functional, UI and Regression are required on H2 | Regression finishes first and Functional delivers twice before UI finishes | three unique reports produce one validation request after UI finishes      |
| US2  | UI replies for H1 or its assignment is cancelled | the other two finish on H2                                                 | the join names UI as outstanding and neither existing success is discarded |

**US3 · Selective retry** — A failed member may be retried independently without replacing completed siblings or treating a late old reply as success. Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.

**Inputs** — groupId, visitId, reviewedHead, requiredAssignments, acceptedReports, joinKey. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/join-tests.ts` owns the central operation. `tests/support/test-group.ts` completes the boundary. Drive one tester, three testers in every completion order and two last reports racing. Retry only a missing slot with a fresh attempt. Restart between acceptance and notification.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
