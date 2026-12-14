# Journey, FinalIndex and ViewCursor contract · 025-complete-runs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W09b and W12b, not a public T3 API. The rules for `Journey.groupIds`, `FinalIndex.artifacts` and `ViewCursor.sequence` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | H2 passed review and three testers are required | two testers report one valid bug and one reports a baseline issue | one correction produces H3, fresh review and three new reports at H3 before finalization |
| US2 | one tester is missing, an old H2 result arrives or Staff remains uncertain | the other roles claim success | no terminal success appears and the unresolved evidence is named |
| US4 | the latest approved criteria all have verified H3 evidence | the Reporter submits a summary | one final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation |
| US5 | a required report was removed or an accepted issue lacks affirmative recheck evidence | the Reporter asks to complete | completion pauses without a false success and identifies the missing proof |
| US7 | a snapshot ends at sequence 40 | 42 arrives before 41 and 41 is later replayed | both changes appear once in order with the same revision across every view |
| US8 | the cursor expires or two payloads disagree at the same sequence | the client reconnects | later updates are held until a verified snapshot replaces the inconsistent view |

**US3, US6 and US9** — FR-004 (one-tester join), FR-008 (historical integrity) and FR-012 (cursor expiration), each checked by its independent test in the [spec](../spec.md).

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — [Plan](../plan.md) steps 2, 5 and 8 own the central operations. Steps 3, 6 and 9 complete each boundary.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
