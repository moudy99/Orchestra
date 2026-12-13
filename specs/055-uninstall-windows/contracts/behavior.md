# Uninstall contract · 055-uninstall-windows

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W14b. It does not assert a public T3 API. The authoritative rule for `Uninstall.dataChoice` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a profile has an active session, a dirty worktree and saved reports | I uninstall while keeping data and repeat the operation | the control is gone and my T3 session, reports, worktree and updater survive |
| US2 | a writer is unsettled or an owned location now points elsewhere | uninstall reaches that resource | it stops safely, leaves unknown data intact and identifies the remaining item |

**US3 · Keep data by default** — Cancelling a data-removal choice must leave reports and their references readable independently of the integration. Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

**Inputs** — manifestId, registrationId, workerIds, dataChoice, remainingPaths, stage. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `installer/windows/uninstall.ts` owns the central operation. `installer/windows/verify-removal.ts` completes the boundary. Rerun after partial removal. Compare ordinary chat, settings, profile state, updater and dirty paths to baseline. Surface any leftover resource without expanding cleanup.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
