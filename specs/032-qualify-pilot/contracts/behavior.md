# Upgrade, Uninstall and Qualification contract · 032-qualify-pilot

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W14b and W15a. It does not assert a public T3 API. The authoritative rules for `Upgrade.stage`, `Uninstall.dataChoice` and `Qualification.caseResults` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | an installed user has saved evidence and the host still supports registration | Orchestra upgrades after a verified backup | FR-002 |
| US2 | T3 changes incompatibly or migration stops halfway | the profile is reopened | FR-003 |
| US4 | a profile has an active session, a dirty worktree and saved reports | I uninstall while keeping data and repeat the operation | FR-006 |
| US5 | a writer is unsettled or an owned location now points elsewhere | uninstall reaches that resource | FR-007 |
| US7 | an authorized disposable project and signed candidate are available | the pilot completes both correction paths, reconnects and removes Orchestra | FR-010 |
| US8 | a required case lacks evidence or a destructive regression appears | the release decision is requested | FR-011 |

**US3 · Forward repair** — A recovery path must preserve newer evidence when a database rollback would erase work committed after activation. Test it as described in the spec.

**US6 · Keep data by default** — Cancelling a data-removal choice must leave reports and their references readable independently of the integration. Test it as described in the spec.

**US9 · Version-specific verdicts** — Changing either host build or the signed candidate invalidates the prior compatibility decision for that combination. Test it as described in the spec.

**Inputs** — The record fields in the data model. Resolve the actor and scope independently. Caller-controlled fields cannot widen access.

**Owners** — The operations in plan steps 2, 5 and 8 own the central records. Steps 3, 6 and 9 complete each boundary.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot write. New work needs explicit intent. Report invalid input separately from an unknown external effect.
