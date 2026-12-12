# Implementation order and agent handoff

[Blueprint](../IMPLEMENTATION.md) · [Engine](engine.md) · [Storage](storage.md) · [Host](host.md) · [Acceptance matrix](../DELIVERY.md#acceptance-scenarios)

## First pull request

Use W02 with A04 and the stale-scope portion of A05. Work from the current main after checking existing spec branches. The objective is one reliable local decision, independent of T3 and paid models.

1. Create `tests/approval.test.ts` and fail on a D1 response to D2. Add fixtures for denied actor, wrong project, unresolved scope, closed question, empty revision feedback and a valid D2 answer.
2. Implement `src/domain/approval.ts` with the [worked decision](engine.md#first-vertical-slice--approve-a-specific-draft). Check the existing domain behavior and preserve v1 compatibility.
3. Add a strict `src/adapters/contracts/answer.ts` decoder with a version discriminant, bounded nonempty IDs, safe natural-number versions and an allowlisted choice. Reject client actor, next step and permission fields.
4. Add `src/application/answer.ts` with one application-owned transaction contract and a fake in `tests/support/answer-store.ts`. Simulate a lost response, duplicate request and an injected failure. Assert the question, receipt, version, sequence and number of planned operations.
5. Run `node --test tests/approval.test.ts`, then the [standard repository checks](../DEVELOPMENT.md). Document the examples and stop after one queued plan. Do not add a host SDK, SQLite, visual editor or real agent to this slice.
