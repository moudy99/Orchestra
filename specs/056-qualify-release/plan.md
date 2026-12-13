# Implementation plan · Qualify the first Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W15a · A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 032-exercise-team, 033-finalize-run, 044-show-team-chat, 045-inspect-workflow, 046-inspect-artifacts, 048-rerun-snapshot, 049-export-evidence, 050-remove-history, 051-configure-project, 054-upgrade-windows, 055-uninstall-windows. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

An offline simulation establishes logic only. A release verdict requires direct observations of installation, agent identity, controlled writes and removal on every claimed pairing.

Require 052 only for local execution. Recheck all earlier approvals before using a real profile.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `tests/support/pilot-matrix.ts` — Index all 25 acceptance cases and the authorized pilot by exact host pair and package digest. Require access, spending, workspace and rollback approvals before any real activity.
2. `scripts/qualify-release.ts` — Verify evidence links, scope, observed build identities, consent and cleanup. Reject missing or stale evidence and distinguish incompatible from untested. Require 052 evidence when applicable.
3. `docs/RELEASE_QUALIFICATION.md` — Record the signed candidate, verified install through uninstall trace, all residual limitations and the owner decision. Update docs/README.md. Keep live release blocked on any unproved required guarantee.

## Integration checkpoint

Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/qualify-release.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Qualification.caseResults](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the pairing stays unqualified and identifies the failing case and recovery owner. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `docs/RELEASE_QUALIFICATION.md`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Qualification defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. This feature prepares a decision. It does not publish binaries, create a release or authorize paid activity.
