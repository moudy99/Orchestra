# ChatActivity contract · 044-show-team-chat

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W12b. It does not assert a public T3 API. The authoritative rule for `ChatActivity.actualModel` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two testers run while one falls back | the old model delivers a late message | the current attempt remains selected and each tester retains its own history and final response |
| US2 | a second tab answers an open question | I submit the old card or reconnect | the stale action closes without another answer and my scroll and unsent feedback survive |

**US3 · Two surfaces, one answer** — Answering in Workflow must close the same pending question in Chat. A delayed Chat response must not reopen the card. Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

**Inputs** — threadId, visitId, attemptId, roleName, requestedModel, actualModel, questionId, artifactRef. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/run/QuestionCard.tsx` owns the central operation. `src/adapters/t3/surface.ts` completes the boundary. Bind to the supported original thread rendering mechanism. Preserve scroll, history and ordinary model choice. Test delayed messages, restored sessions and closing the card from another surface.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
