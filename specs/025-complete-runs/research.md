# Decisions · Complete a Full Team run and rebuild its view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Reusing the same correction path prevents a tester-discovered bug from skipping independent review. Isolated test work avoids interference between testers. A verified index lets users inspect every claim. A model-authored success flag alone cannot establish a completed run. One contiguous cursor prevents chat and workflow from diverging. Rebuilding a projection must never resubmit an operation.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 preconditions unprotected. Choose the explicit Journey, FinalIndex and ViewCursor boundaries and prove each protected outcome. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The baseline [offline simulation](../../src/simulate.ts) is a comparison point only and cannot establish acceptance. The constraints come from W09b, W12b and A03, A10–A12, A14–A17, A21 in the [fixture inputs](quickstart.md). The predecessors, fixture rules and exclusions are in the [plan](plan.md) and [spec](spec.md).
