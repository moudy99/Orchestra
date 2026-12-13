# Draft contract · 027-interview-user

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W07a. It does not assert a public T3 API. The authoritative rule for `Draft.criteria` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | D1 leaves collision handling open | I answer that names must be unique within the project and request revision | D2 shows the new criterion, what changed and no repeated question about uniqueness |
| US2 | an earlier tab presents D1 after D2 was issued | I answer the obsolete question | D2 remains current and no approval or planning action is accepted |

**US3 · Change visibility** — When a criterion disappears between drafts the user must see the removal before approval. A previous answer cannot silently approve the new scope. Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

**Inputs** — draftId, parentDigest, goal, criteria, assumptions, exclusions, unresolved, questionId. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/interview.ts` owns the central operation. `src/application/answer.ts` completes the boundary. Route approve and revise through the trusted decision. Reject a stale digest, blank feedback or unresolved scope. Recover the same question after reopening and apply visit limits to repeated interviews.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
