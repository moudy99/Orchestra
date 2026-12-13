# Tasks · Import and export a portable team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 036-manage-library. Record available evidence and baseline behavior in `specs/037-exchange-workflows/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/037-exchange-workflows/contracts/behavior.md` in `tests/exchange-workflows.test.ts` and exercise the existing public boundary first.

## US1 · Import and export a portable team

- [ ] T003 [US1] Add a failing example in `tests/exchange-workflows.test.ts` for FR-001 and FR-002. Assert that the draft retains the graph and asset digests while local provider access needs rebinding.
- [ ] T004 [US1] In `src/adapters/contracts/portable-team.ts` implement FR-001 against `data-model.md` → `PortableTeam.assets`. Decode one size-bounded JSON document. Validate the version, exact fields, referenced asset hashes and unique logical names. Reject path traversal, links and executable conditions.
- [ ] T005 [US1] In `src/application/exchange-workflow.ts` implement FR-002 and enforce `data-model.md` → `PortableTeam.assets`. Export an allowlist of revision content only. Strip machine identity, grants, history, local paths and authentication. Import as an untrusted new draft and compile before publish.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/exchange-workflows.test.ts` reproduce FR-003. Given a package has an unknown version, redirected asset or hidden grant, exercise the case where I open the import preview. Assert that the invalid field is identified and no existing workflow changes.
- [ ] T007 [US2] In `src/presentation/designer/ImportPreview.tsx` complete FR-003 and FR-004. Show differences, missing bindings, requested capabilities and name collisions. Confirm explicitly. Cancel leaves the library unchanged. Verify exported bytes against a synthetic secret sentinel.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/exchange-workflows.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Portability without authority

- [ ] T009 [US3] In `tests/exchange-workflows.test.ts` add the SC-004 regression. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/designer/ImportPreview.tsx` and its owning operation in `src/application/exchange-workflow.ts`. Importing an identical package twice must not silently replace an existing workflow or reuse its tool grants.

## Verification and handoff

- [ ] T011 Run `specs/037-exchange-workflows/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A17, A18, A19 in `specs/037-exchange-workflows/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
