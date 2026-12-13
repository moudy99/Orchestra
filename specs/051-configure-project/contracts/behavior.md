# ProjectSettings contract · 051-configure-project

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11a. It does not assert a public T3 API. The authoritative rule for `ProjectSettings.revision` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | projects P and Q use the same saved team | I change the default and provider order in P | new P runs preview the new choices while Q and historical runs retain their original values |
| US2 | a required provider disappears or access is revoked during an active run | the next action is checked | new disclosure is prevented and the user sees which binding needs attention |

**US3 · Different project, same provider** — A provider authorized for one project must remain unavailable to another until explicitly approved there. Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

**Inputs** — projectId, revision, defaultTeamId, roleBindings, grantRefs, budgets, retentionChoice. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/update-settings.ts` owns the central operation. `src/presentation/designer/ProjectSettings.tsx` completes the boundary. Show destination, access and budget differences. Keep Orchestra off until explicitly selected. Exercise revoked providers, stale settings windows and loss of access without exposing raw keys.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
