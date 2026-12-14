# Tasks · Export and remove run records and install Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `specs/031-records-and-install/plan.md`. Record available evidence and baseline behavior in `specs/031-records-and-install/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/031-records-and-install/contracts/behavior.md` in `tests/records-and-install.test.ts` and exercise the existing public boundary first.

## US1 · Preview a redacted run export

- [x] T003 [US1] Add a failing example in `tests/records-and-install.test.ts` for FR-001 and FR-002. Assert that the manifest matches the exported bytes and contains only approved relative references.
- [x] T004 [US1] In `src/domain/export-policy.ts` implement FR-001 against `data-model.md` → `ExportPreview.manifestDigest`, following plan step 1.
- [x] T005 [US1] In `src/application/export-run.ts` implement FR-002 and enforce `ExportPreview.manifestDigest`, following plan step 2.

## US2 · Protect an approved export

- [x] T006 [US2] In `tests/records-and-install.test.ts` reproduce FR-003. Given a selected report changes after preview or I cancel, let the export reach its destination write. Assert that no unapproved bundle is created and a new preview is required.
- [ ] T007 [US2] In `src/presentation/run/ExportPreview.tsx` complete FR-003 and FR-013 for exports, following plan step 3.

## US3 · Export collision

- [x] T008 [US3] In `tests/records-and-install.test.ts` add the SC-003 regression. Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.
- [ ] T009 [US3] Enforce FR-004 at the boundary of `ExportPreview.tsx` and its owning operation in `src/application/export-run.ts`.

## US4 · Remove selected inactive history

- [x] T010 [US4] Add a failing example in `tests/records-and-install.test.ts` for FR-005 and FR-006. Assert that only the exclusive owned evidence is removed and the shared artifact still verifies.
- [x] T011 [US4] In `src/domain/retention.ts` implement FR-005 against `data-model.md` → `RemovalIntent.exclusiveIds`, following plan step 4.
- [x] T012 [US4] In `src/application/remove-history.ts` implement FR-006 and enforce `RemovalIntent.exclusiveIds`, following plan step 5.

## US5 · Protect a removal preview

- [x] T013 [US5] In `tests/records-and-install.test.ts` reproduce FR-007. Given a selected run becomes active or a directory is redirected after preview, confirm the old selection. Assert that cleanup stops before touching protected files and the changed inventory is shown.
- [ ] T014 [US5] In `src/presentation/run/RemovalPreview.tsx` complete FR-007 and FR-013 for removals, following plan step 6.

## US6 · Cleanup interruption

- [x] T015 [US6] In `tests/records-and-install.test.ts` add the SC-006 regression. Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.
- [ ] T016 [US6] Enforce FR-008 at the boundary of `RemovalPreview.tsx` and its owning operation in `src/application/remove-history.ts`.

## US7 · Install Orchestra once per user

- [x] T017 [US7] Add a failing example in `tests/records-and-install.test.ts` for FR-009 and FR-010. Assert that one action appears, the original chat works and my sessions and updater stay intact.
- [x] T018 [US7] In `installer/windows/manifest.ts` implement FR-009 against `data-model.md` → `PackageManifest.ownedPaths`, following plan step 7.
- [x] T019 [US7] In `installer/windows/install.ts` implement FR-010 and enforce `PackageManifest.ownedPaths`, following plan step 8.

## US8 · Protect an installation

- [x] T020 [US8] In `tests/records-and-install.test.ts` reproduce FR-011. Given signature validation fails or the connected host pairing is unsupported, attempt installation. Assert that no registration or T3 file changes occur and a compatibility report explains the stop.
- [x] T021 [US8] In `installer/windows/verify.ts` complete FR-011 and FR-013 for installation, following plan step 9.

## US9 · Interrupted registration

- [x] T022 [US9] In `tests/records-and-install.test.ts` add the SC-009 regression. Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.
- [x] T023 [US9] Enforce FR-012 at the boundary of `verify.ts` and its owning operation in `installer/windows/install.ts`.

## Verification and handoff

- [x] T024 Exercise repeated and reopened observations for US1, US2, US4, US5, US7 and US8 in `tests/records-and-install.test.ts`. Compare subject, disposition and effects against SC-001, SC-002, SC-004, SC-005, SC-007, SC-008 and SC-010. Check redaction and isolation.
- [x] T025 Run `specs/031-records-and-install/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A02, A16, A17, A23, A24, A25 in `specs/031-records-and-install/progress.md`.
- [x] T026 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 come first. Each story group follows its primary story, then protection, then the additional boundary: T003–T009 export, T010–T016 removal, T017–T023 installation. Removal follows export because retained exports are protected. T024–T026 require all nine stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
