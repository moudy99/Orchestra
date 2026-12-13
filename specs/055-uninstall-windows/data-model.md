# Uninstall · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Uninstall | `manifestId`, `registrationId`, `workerIds`, `dataChoice`, `remainingPaths`, `stage` |
| Uninstall.dataChoice | retain by default with separate explicit confirmation for any eligible evidence removal |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The control is gone and my T3 session, reports, worktree and updater survive. |
| Refused or interrupted evidence | It stops safely, leaves unknown data intact and identifies the remaining item. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Compare registration identity, current file targets and owned payload inventory. Reject ambiguous links and unknown files. List retained reports and user work separately. Stop only owned workers, reconcile uncertain writes, unregister the exact contribution and remove verified owned payloads. Delegate optional evidence removal to the existing confirmed policy. See [implementation sequence](plan.md) for the final integration.
