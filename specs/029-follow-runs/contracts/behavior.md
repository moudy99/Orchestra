# ChatActivity, VisitView and ProjectSettings contract · 029-follow-runs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11a and W12b–W13a. It does not assert a public T3 API. The authoritative rules for `ChatActivity.actualModel`, `VisitView.visitId` and `ProjectSettings.revision` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two testers run while one falls back | the old model delivers a late message | the current attempt remains selected and each tester retains its own history and final response |
| US2 | a second tab answers an open question | I submit the old card or reconnect | the stale action closes without another answer and my scroll and unsent feedback survive |
| US4 | a team returns to Planner twice and two testers are now active | I select an earlier visit and switch between graph and list | prior evidence stays selected while both views agree on active work, head and remaining limits |
| US5 | a pause is pending or a tester is missing | I open the join and request an unavailable action | the blocker names the outstanding assignment and no new action is sent |
| US7 | projects P and Q use the same saved team | I change the default and provider order in P | new P runs preview the new choices while Q and historical runs retain their original values |
| US8 | a required provider disappears or access is revoked during an active run | the next action is checked | new disclosure is prevented and the user sees which binding needs attention |

**US3 · Two surfaces, one answer** — FR-004. Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

**US6 · Stable historic selection** — FR-008. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

**US9 · Different project, same provider** — FR-012. Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/presentation/run/QuestionCard.tsx` owns the chat answer and `src/adapters/t3/surface.ts` completes it. `src/presentation/run/WorkflowView.tsx` owns VisitView and `VisitDetails.tsx` completes it. `src/application/update-settings.ts` owns ProjectSettings and `src/presentation/designer/ProjectSettings.tsx` completes it.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
