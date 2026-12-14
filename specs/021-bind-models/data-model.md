# Budget, Binding and Fallback · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Budget | `runId`, `visitId`, `activeIntervals`, `visitCount`, `attemptCount`, `stepMinutes`, `runMinutes` |
| Budget.visitCount | one charge per newly opened visit including interview and repeat, maximum 100 in the starter |
| Binding | `roleId`, `assignmentId`, `promptDigest`, `skillDigests`, `instanceId`, `model`, `options`, `grantId` |
| Binding.skillDigests | ordered immutable digests of only the selected permitted skill files |
| Fallback | `assignmentId`, `attemptId`, `reason`, `usedPairs`, `remainingPairs`, `inputDigests`, `effectKey` |
| Fallback.reason | only a confirmed quota or rate-limit refusal with known effect state permits selection |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The visit counts once and overlapping active time is counted once for the run. Each assignment displays its own effective model, prompt source and allowed tools. One new attempt receives the same approved input digests and the change is attributed. |
| Refused or interrupted evidence | No further work starts and the exhausted allowance is displayed. The unmet capability is visible and no project context is sent. No alternate receives data and the run shows the precise recovery action. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — `admit-work` charges Budget from trusted elapsed intervals and `recover` rebuilds it from recorded opens and closes. The models adapter and `binding` resolve Binding, and `preflight` freezes its digests before dispatch. The failures adapter types the Fallback reason, `binding` selects the next unused pair within the remaining Budget, and `dispatch` opens the new attempt. See [implementation sequence](plan.md) for the final integration.
