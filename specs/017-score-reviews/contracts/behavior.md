# Evaluation contract · 017-score-reviews

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05a. It does not assert a public T3 API. The authoritative rule for `Evaluation.scores` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a review contains R1, R2 and R3 on H1 | Staff returns scores 5, 5.1 and 10 in reverse order with reasons | one batch contains only R2 and R3 in review order and R1 stays visible |
| US2 | a finding is missing, repeated or from another revision | Staff attempts to clear the review | no correction or tester group opens and the missing evidence is identified |

**US3 · Scoring boundaries** — Only findings strictly above five can require correction. Accept zero and ten, reject values outside that range and never round before comparing. Compare scores 0, 5, 5.1, 10, -1 and 11. Require one reason per ID. Verify an explicit empty review separately from an absent review.

**Inputs** — reviewId, head, expectedIds, scores, reasons, requiredIds. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/decisions.ts` owns the central operation. `src/application/record-scores.ts` completes the boundary. Persist dispositions and parent report digest together. Propose one correction batch or a clear outcome to the transition owner. Pause incomplete coverage and preserve the original review.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
