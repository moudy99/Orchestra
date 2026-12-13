# Frame contract · 052-bridge-local-owner

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rule for `Frame.protocol` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the owner decision selected local execution and a verified T3 bridge exists | the client reconnects after an accepted command | the original receipt and missing events are recovered without a second dispatch |
| US2 | a remote peer, unsupported protocol, forged actor or oversized message is presented | the connection attempts a command | no project data is read and no work is scheduled |

**US3 · Transport fragmentation** — Splitting a valid message across reads must not create multiple commands. A rejected peer must see no private response. Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.

**Inputs** — protocol, kind, correlationId, projectId, requestId, payload. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/windows/bridge.ts` owns the central operation. `src/entrypoints/local.ts` completes the boundary. Wire a single per-user owner with the existing command, snapshot, receipt and subscription boundaries. Bound replay buffers and refresh on gaps. Skip this feature entirely if host durability qualifies.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
