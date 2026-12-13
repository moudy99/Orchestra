# ViewCursor contract · 043-project-run-events

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W12b. It does not assert a public T3 API. The authoritative rule for `ViewCursor.sequence` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a snapshot ends at sequence 40 | 42 arrives before 41 and 41 is later replayed | both changes appear once in order with the same revision across every view |
| US2 | the cursor expires or two payloads disagree at the same sequence | the client reconnects | later updates are held until a verified snapshot replaces the inconsistent view |

**US3 · Cursor expiration** — If the saved sequence is no longer available, all views must replace their stale state together without replaying a user command. Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.

**Inputs** — projectId, runId, sequence, version, activeAttempts, openQuestion, head. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/subscribe.ts` owns the central operation. `src/adapters/t3/subscriptions.ts` completes the boundary. Share one subscription per project and run. Dispose on access loss or project switch. Prevent ephemeral tokens or late superseded events from changing a committed decision.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
