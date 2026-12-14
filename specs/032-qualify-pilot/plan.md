# Implementation plan · Upgrade, uninstall and qualify the Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W14b, W15a · A01–A25 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 022-own-runs, 025-complete-runs, 029-follow-runs, 030-inspect-history, 031-records-and-install. Require 022-own-runs only for local execution. Verify them on current main and rebase onto it, retaining all merged register entries. Do not merge on a fake prerequisite.

The chosen approach is in [research](research.md). Recheck all earlier approvals before using a real profile.

## Technical context

Use strict TypeScript, explicit .ts imports and Node 24.12+. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner per durable change.

## Build order and boundary decisions

1. `installer/windows/preflight.ts` — Invalidate stale host proof on reconnect, acquire a lifecycle lock and quiesce owned work. Reconcile any uncertain writer before permitting data changes.
2. `installer/windows/upgrade.ts` — Verify an openable consistent backup. Apply ordered migrations once, atomically switch the payload reference and record each stage. Restore old data only when no newer writes would be lost.
3. `installer/windows/repair.ts` — Compare actual registration and manifest, recover from each interruption and reopen incompatible data read-only. Verify no T3 downgrade or channel change and preserve a forward-repair path.
4. `installer/windows/inventory.ts` — Compare registration identity, current file targets and owned payload inventory. Reject ambiguous links and unknown files. List retained reports and user work separately.
5. `installer/windows/uninstall.ts` — Stop only owned workers, reconcile uncertain writes, unregister the exact contribution and remove verified owned payloads. Delegate optional evidence removal to the existing confirmed policy from 031-records-and-install.
6. `installer/windows/verify-removal.ts` — Rerun after partial removal. Compare ordinary chat, settings, profile state, updater and dirty paths to baseline. Surface any leftover resource without expanding cleanup.
7. `tests/support/pilot-matrix.ts` — Index all 25 acceptance cases and the authorized pilot by exact host pair and package digest. Require access, spending, workspace and rollback approvals before any real activity.
8. `scripts/qualify-release.ts` — Verify evidence links, scope, observed build identities, consent and cleanup. Reject missing or stale evidence and distinguish incompatible from untested. Require 022-own-runs evidence when applicable.
9. `docs/RELEASE_QUALIFICATION.md` — Record the signed candidate, verified install through uninstall trace, all residual limitations and the owner decision. Update docs/README.md. Keep live release blocked on any unproved required guarantee.

## Integration checkpoint

Run the US3, US6 and US9 checks. Keep the public acceptance boundary in `tests/qualify-pilot.test.ts`. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md`.

## Failure and recovery

Protect the identity and constraints in [Upgrade.stage, Uninstall.dataChoice and Qualification.caseResults](data-model.md). Reproduce US2, US5 and US8 before wiring each boundary and compare before and after evidence. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without raw model output or secrets.

**Rollback** — Isolate changes at `repair.ts`, `verify-removal.ts` and `RELEASE_QUALIFICATION.md`. Preserve previous accepted evidence and the v1 entrypoint. Version any new persisted format, test a prior snapshot and an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Follow the fixture and live evidence rules in the technical context. |
| II · Single authority | One owner per record, as in the contract. Views and fixtures cannot dispatch. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01–A25 within this boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
