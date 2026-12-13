# ViewCursor · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ViewCursor | `projectId`, `runId`, `sequence`, `version`, `activeAttempts`, `openQuestion`, `head` |
| ViewCursor.sequence | last contiguous committed sequence for this run, no advance across a gap |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Both changes appear once in order with the same revision across every view. |
| Refused or interrupted evidence | Later updates are held until a verified snapshot replaces the inconsistent view. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Reduce committed batches into a read-only snapshot. Group by visit and attempt. Project terminal state, questions, active model identities and counters. Ignore exact repeats and flag conflicting duplicates. Acquire a snapshot and buffered changes without a subscription gap. Resume after its high-water mark. Fetch missing ranges, bound the queue and replace the snapshot on overflow or expired history. See [implementation sequence](plan.md) for the final integration.
