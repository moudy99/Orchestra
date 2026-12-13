# Why implementation starts with 007

[Development queue](https://github.com/moudy99/Orchestra/blob/docs/orchestra-specifications/specs/QUEUE.md) · [Architecture](ARCHITECTURE.md) · [Spec 007](../specs/007-approve-scope/spec.md)

Spec numbers identify work. Dependencies determine the order.

- [001](../specs/001-t3-integration/tasks.md) investigates whether the original T3 composer can host Orchestra and which interfaces can prove user identity, model selection, cancellation and recovery. Its next task is T003. The native button and live execution remain unverified.
- [002–006](../specs/README.md) cover the team template, review automation, walkthrough and contributor tools.
- [007](../specs/007-approve-scope/plan.md) implements a decision that every host must respect. Given a trusted project and actor, can that person approve this exact draft once? A controlled offline store can answer that question while 001 continues.
- [008](https://github.com/moudy99/Orchestra/tree/008-decode-reports/specs/008-decode-reports) is the next independent feature. Rebase the prepared branch on current main and keep one new spec per PR. Before live work check the required 001 capability evidence. Use 052 only if the owner decision selects local execution.

## What an answer does

[answerScope](../src/answer.ts) takes a transactional store, trusted context and untrusted command. The caller must authenticate an authorized human and check current project access before calling this function or reading a receipt. Do not call it with a model report or derive the trusted context from the message.

```json
{
  "protocol": 1,
  "type": "answer",
  "payload": {
    "requestId": "K",
    "runId": "R",
    "questionId": "Q2",
    "expectedVersion": 8,
    "draftDigest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "choice": "approve"
  }
}
```

For a matching complete draft this reserves one planning intent. A revision request uses `choice: "revise"` with nonblank feedback and reserves one interview. Neither path starts a model. The strict decoder accepts IDs of 1–128 ASCII letters, digits, underscores or hyphens. Feedback is limited to 8192 UTF-16 code units before trimming. An approval cannot carry feedback.

The application checks an existing receipt before testing the current question version. Retry a lost reply with the same key and payload. An altered command under that key conflicts. A stale answer, unresolved approval or unauthorized request leaves the question untouched. The owner can retrieve accepted evidence through `readAnswer` with the trusted context and request ID. Never log raw feedback.

## Verification boundary

Run `node --test tests/approve-scope.test.ts`. The [copy-on-write test store](../tests/support/answer-store.ts) models both serial orders for competing submissions and rolls back an injected failure. It has no production persistence. A future durable owner must repeat these tests across real connections and process restarts. The original v1 simulator remains a separate reference trace.
