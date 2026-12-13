# Implementation plan · Install Orchestra once per user

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W14a · A01, A02, A24 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 041-register-composer, 042-capture-request, 051-configure-project. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

An owned manifest supports repair without modifying installed T3 resources. Packaging technology depends on the supported registration interface established in 001.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `installer/windows/manifest.ts` — Validate package identity, supported build matrix, architecture, signature, hashes, available disk and approved registration contract. Include a bundled runtime only for the chosen local owner.
2. `installer/windows/install.ts` — Stage an independently versioned OrchestraSetup.exe payload under a user-owned location, run a read-only self-test and journal registration and activation. Require 052 if local bridging was selected.
3. `installer/windows/verify.ts` — Compare original settings, accounts, update channel and existing and new threads. Test interruption before and after registration, repeated install and failed verification. Restore previous selection where safe.

## Integration checkpoint

Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/install-windows.test.ts`.

## Failure and recovery

Protect the identity and constraints in [PackageManifest.ownedPaths](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no registration or T3 file changes occur and a compatibility report explains the stop. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `installer/windows/verify.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of PackageManifest defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A02, A24 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No real installation, signing or distribution without separate authorization. Fixture manifests cannot establish compatibility.
