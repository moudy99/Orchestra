# Upgrade, Uninstall and Qualification · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Upgrade | `oldVersion`, `newVersion`, `hostPair`, `schemaVersion`, `backupRef`, `stage`, `activePayload` |
| Upgrade.stage | detected, staged, quiesced, backed-up, migrated, activated, verified, recovery-required, rolling-back or rolled-back. `registrationId`, `manifestDigest` and `planDigest` bind a resume to the original request. `newerWrites` records data written outside the upgrade, which forbids rollback |
| Uninstall | `manifestId`, `registrationId`, `workerIds`, `dataChoice`, `remainingPaths`, `stage` |
| Uninstall.dataChoice | retain by default with separate explicit confirmation for any eligible evidence removal |
| Qualification | `candidateDigest`, `desktopBuild`, `serverBuild`, `owner`, `caseResults`, `evidenceRefs`, `limitations`, `decision` |
| Qualification.caseResults | one attributable verdict for each A01 through A25 on the claimed pairing, with explicit live versus simulated provenance |
| Provenance | Bind to the authorized project and original subject. Do not infer authority from display text. |
| Accepted and refused evidence | The expected observation for each story in the [contract](contracts/behavior.md). |

Keep identifiers opaque and stable. Version the serialization boundary, validate required fields and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value differs from an empty collection.

**Producer and consumer** — Plan steps 1, 4 and 7 produce the rules. Steps 2, 5 and 8 consume and enforce them. See [implementation sequence](plan.md) for the final integration.
