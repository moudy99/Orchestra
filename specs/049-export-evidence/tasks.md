# Tasks · Preview a redacted run export

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 046-inspect-artifacts, 047-browse-history. Record available evidence and baseline behavior in `specs/049-export-evidence/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/049-export-evidence/contracts/behavior.md` in `tests/export-evidence.test.ts` and exercise the existing public boundary first.

## US1 · Preview a redacted run export

- [ ] T003 [US1] Add a failing example in `tests/export-evidence.test.ts` for FR-001 and FR-002. Assert that the manifest matches the exported bytes and contains only approved relative references.
- [ ] T004 [US1] In `src/domain/export-policy.ts` implement FR-001 against `data-model.md` → `ExportPreview.manifestDigest`. Allowlist public summary fields and selected reports. Remove account state, prompts, credentials, source and private paths by default. List omissions and unknown usage honestly.
- [ ] T005 [US1] In `src/application/export-run.ts` implement FR-002 and enforce `data-model.md` → `ExportPreview.manifestDigest`. Reauthorize, verify each source hash, render sanitized relative names and bind preview to an immutable manifest. Recheck before exclusive staging and publication.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/export-evidence.test.ts` reproduce FR-003. Given a selected report changes after preview or I cancel, exercise the case where the export would write its destination. Assert that no unapproved bundle is created and a new preview is required.
- [ ] T007 [US2] In `src/presentation/run/ExportPreview.tsx` complete FR-003 and FR-004. Show included and excluded items, reasons and destination. Test synthetic secrets, changed bytes, cancellation, duplicate paths and insufficient disk space. Open the result offline.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/export-evidence.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Export collision

- [ ] T009 [US3] In `tests/export-evidence.test.ts` add the SC-004 regression. Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/run/ExportPreview.tsx` and its owning operation in `src/application/export-run.ts`. A destination that appears after confirmation must never be overwritten silently.

## Verification and handoff

- [ ] T011 Run `specs/049-export-evidence/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A17, A23 in `specs/049-export-evidence/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
