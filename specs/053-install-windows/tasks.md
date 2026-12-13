# Tasks · Install Orchestra once per user

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 041-register-composer, 042-capture-request, 051-configure-project. Record available evidence and baseline behavior in `specs/053-install-windows/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/053-install-windows/contracts/behavior.md` in `tests/install-windows.test.ts` and exercise the existing public boundary first.

## US1 · Install Orchestra once per user

- [ ] T003 [US1] Add a failing example in `tests/install-windows.test.ts` for FR-001 and FR-002. Assert that one action appears, the original chat works and my sessions and updater stay intact.
- [ ] T004 [US1] In `installer/windows/manifest.ts` implement FR-001 against `data-model.md` → `PackageManifest.ownedPaths`. Validate package identity, supported build matrix, architecture, signature, hashes, available disk and approved registration contract. Include a bundled runtime only for the chosen local owner.
- [ ] T005 [US1] In `installer/windows/install.ts` implement FR-002 and enforce `data-model.md` → `PackageManifest.ownedPaths`. Stage an independently versioned OrchestraSetup.exe payload under a user-owned location, run a read-only self-test and journal registration and activation. Require 052 if local bridging was selected.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/install-windows.test.ts` reproduce FR-003. Given signature validation fails or the connected host pairing is unsupported, exercise the case where I attempt installation. Assert that no registration or T3 file changes occur and a compatibility report explains the stop.
- [ ] T007 [US2] In `installer/windows/verify.ts` complete FR-003 and FR-004. Compare original settings, accounts, update channel and existing and new threads. Test interruption before and after registration, repeated install and failed verification. Restore previous selection where safe.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/install-windows.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Interrupted registration

- [ ] T009 [US3] In `tests/install-windows.test.ts` add the SC-004 regression. Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `installer/windows/verify.ts` and its owning operation in `installer/windows/install.ts`. A repeated installer run must reconcile a previously registered action before attempting a second registration.

## Verification and handoff

- [ ] T011 Run `specs/053-install-windows/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A02, A24 in `specs/053-install-windows/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
