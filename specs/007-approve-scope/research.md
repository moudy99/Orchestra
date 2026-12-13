# Decisions · Approve one requirements draft

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A receipt resolves a lost response even after Q2 closes. A version check first would incorrectly reject that retry.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a second tab still shows D1 or a report claims approval. Choose the explicit Answer boundary and prove that Q2 stays open, no action is reserved and the owner can still revise D2. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

Independent against the existing v1 baseline. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W02a and A04, A05, A07. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Actual Planner dispatch, persistent storage and T3 authentication are separate features.
