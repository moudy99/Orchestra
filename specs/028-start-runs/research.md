# Decisions · Recover drafts and start runs from the composer

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A successful response for a prior edit is insufficient to mark newer work saved. Generation and parent solve different races. A working library command cannot prove a bundled composer contribution. Without an approved hook the composer stories remain blocked after fixture work. An optimistic clear loses a user draft when dispatch fails. Clearing by matching receipt protects text written after Send.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 cases unprotected: a parent published from a second window, an unsupported host build and a stale confirmation during preflight. Choose the explicit EditorDraft, Contribution and Submission boundaries and prove each refusal from the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

See the predecessors in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Follow the fixture and live-evidence rules in the plan’s technical context.

The constraints come from Orchestra W11b–W12a and A01, A02, A07, A18, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. The exclusions in the [spec](spec.md) apply.
