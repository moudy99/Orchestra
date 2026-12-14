# Decisions · Upgrade, uninstall and qualify the Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A package rollback alone cannot reverse schema changes. Compatible binaries and verified recoverable data must be considered together. A per-user uninstall must not infer ownership from a directory prefix. Explicit inventory protects user data and independent application updates. An offline simulation establishes logic only. A release verdict requires direct observations of installation, agent identity, controlled writes and removal on every claimed pairing.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 conflicts unprotected. Choose the explicit Upgrade, Uninstall and Qualification boundaries and prove their protected outcomes. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) cannot establish this feature’s acceptance.

The constraints come from Orchestra W14b, W15a and A01–A25, with fixture inputs in [quickstart](quickstart.md). The exclusions in the [spec](spec.md) apply.
