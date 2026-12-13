# Correction · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Correction                      | `roundId`, `sourceGate`, `head`, `canonicalIds`, `reviewRounds`, `qaRounds`, `totalRounds`, `attempts`                          |
| Correction.canonicalIds         | nonempty deduplicated required set with prior charges counted by distinct round ID                                              |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | One round is charged once and both issues receive one attempt.                                                                  |
| Refused or interrupted evidence | The run pauses with its history and no new round or planning action is written.                                                 |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Compare proposed charges against the pinned starter limits of 3 review, 3 QA, 5 combined and 2 per issue. Check every limit before applying any increment. Atomically record the batch, charge one total and one source round, increment each affected issue once and queue one Planner intent. Hold on unresolved or unverified progress. See [implementation sequence](plan.md) for the final integration.
