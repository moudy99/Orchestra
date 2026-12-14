# 021 · Implementation plan

[Requirements](spec.md) · [Tasks](tasks.md) · [Data](data-model.md) · [Decisions](research.md) · [Verification](quickstart.md)

Rebase onto current main. Check 011 handoffs, 012 start, 014 claims, 016 control and 020 corrections. Spec 001 must establish a supported channel, verified tools and cleanup on a disposable profile before any live work.

## Implementation order

1. W05c. Compute the union of trusted activity in `domain/budget.ts`. Use `application/admit-work.ts` before opening a visit and dispatching. On restart, `application/recover.ts` holds uncertain activity. Pass US1–US3 before binding.
2. W06a. Decode a supplied inventory in `adapters/t3/models.ts`. Apply role ceilings in `domain/binding.ts`. Resolve approved bytes and freeze digests in `application/preflight.ts`. Pass US4–US6 before routing.
3. W06b. Classify transport refusals in `adapters/t3/failures.ts`. Filter candidates in binding. Extend the existing claim and send in `application/dispatch.ts`, retaining its atomic attempt check. Pass US7–US9.

Paths are under [src](../../src). Use strict erasable TypeScript and Node 24.12+. See [architecture](../../docs/ARCHITECTURE.md).

## Constitution and rollback

Preserve T3. Use offline fixtures only. One execution owner supplies the project, policy, grants, budget and clock. Never infer authority from prompts. Keep safe refusal codes separate from unexpected exceptions. Run the [acceptance cases](quickstart.md) and record evidence in [progress](progress.md).

Roll back the routed dispatch changes together. Retain existing v1 replay and accepted evidence. No new persisted format in this slice. Future persistence needs version checks and interrupted migration tests.
