# PortableTeam, AssignmentDraft and GraphEdit · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| PortableTeam | `schemaVersion`, `workflow`, `assets`, `assetDigests`, `roleDefaults`, `requiredCapabilities` |
| PortableTeam.assets | unique relative logical IDs with declared content hashes, no absolute paths or credential material |
| AssignmentDraft | `roleId`, `stepId`, `displayName`, `systemPrompt`, `skillIds`, `permissions`, `primary`, `alternates` |
| AssignmentDraft.alternates | ordered distinct provider-instance and model pairs with no duplicate of the primary |
| GraphEdit | `nodeIds`, `edgeIds`, `ports`, `position`, `condition`, `joinId`, `counterId`, `selectedId` |
| GraphEdit.edgeIds | unique stable references with compatible source output and target input types |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 expected observations in the [contract](contracts/behavior.md). |
| Refused or interrupted evidence | The US2, US5 and US8 expected observations in the contract. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — `portable-team.ts` decodes PortableTeam and `exchange-workflow.ts` imports it as an untrusted new draft. AssignmentDraft and GraphEdit are reducer edits to that same draft document. See [implementation sequence](plan.md).
