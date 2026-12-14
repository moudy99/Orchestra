# Implementation plan · Export and remove run records and install Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13b, W14a · A01, A02, A16, A17, A23, A24, A25 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 022-own-runs (only if local bridging was selected), 028-start-runs, 029-follow-runs, 030-inspect-history. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

The chosen approach and its alternative are in [research](research.md).

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. The installer uses strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/export-policy.ts` — Allowlist public summary fields and selected reports. Remove account state, prompts, credentials, source and private paths by default. List omissions and unknown usage honestly.
2. `src/application/export-run.ts` — Reauthorize, verify each source hash, render sanitized relative names and bind preview to an immutable manifest. Recheck before exclusive staging and publication.
3. `src/presentation/run/ExportPreview.tsx` — Show included and excluded items, reasons and destination. Test synthetic secrets, changed bytes, cancellation, duplicate paths and insufficient disk space. Open the result offline.
4. `src/domain/retention.ts` — Partition active, referenced, unknown and exclusively owned records. Preserve worktrees, user files, exports and other project roots. Require explicit confirmation tied to the preview.
5. `src/application/remove-history.ts` — Recheck membership, version, activity and reference counts. Tombstone eligible records before unlinking only verified owned paths. Journal progress for interrupted cleanup.
6. `src/presentation/run/RemovalPreview.tsx` — Display exactly what remains and why. Verify cancellation, a shared artifact, a resumed run, external path replacement and retry after one unlink failure in a temporary root.
7. `installer/windows/manifest.ts` — Validate package identity, supported build matrix, architecture, signature, hashes, available disk and approved registration contract. Include a bundled runtime only for the chosen local owner.
8. `installer/windows/install.ts` — Stage an independently versioned OrchestraSetup.exe payload under a user-owned location, run a read-only self-test and journal registration and activation. Require 022-own-runs local bridging evidence if local bridging was selected.
9. `installer/windows/verify.ts` — Compare original settings, accounts, update channel and existing and new threads. Test interruption before and after registration, repeated install and failed verification. Restore previous selection where safe.

## Integration checkpoint

Run the US3, US6 and US9 checks from the [contract](contracts/behavior.md): a destination created after preview, a resumed cleanup with a newly shared artifact and interrupted registration.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/records-and-install.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ExportPreview.manifestDigest, RemovalIntent.exclusiveIds and PackageManifest.ownedPaths](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence against the protected outcome in the contract. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `ExportPreview.tsx`, `RemovalPreview.tsx` and `verify.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Follow the fixture and live evidence rules in the technical context. |
| II · Single authority | Use the owner of each record defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A02, A16, A17, A23, A24, A25 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
