# Tasks · Qualify the first Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 032-exercise-team, 033-finalize-run, 044-show-team-chat, 045-inspect-workflow, 046-inspect-artifacts, 048-rerun-snapshot, 049-export-evidence, 050-remove-history, 051-configure-project, 054-upgrade-windows, 055-uninstall-windows. Record available evidence and baseline behavior in `specs/056-qualify-release/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/056-qualify-release/contracts/behavior.md` in `tests/qualify-release.test.ts` and exercise the existing public boundary first.

## US1 · Qualify the first Windows pilot

- [ ] T003 [US1] Add a failing example in `tests/qualify-release.test.ts` for FR-001 and FR-002. Assert that the build pair has attributable evidence for every required outcome and a documented rollback.
- [ ] T004 [US1] In `tests/support/pilot-matrix.ts` implement FR-001 against `data-model.md` → `Qualification.caseResults`. Index all 25 acceptance cases and the authorized pilot by exact host pair and package digest. Require access, spending, workspace and rollback approvals before any real activity.
- [ ] T005 [US1] In `scripts/qualify-release.ts` implement FR-002 and enforce `data-model.md` → `Qualification.caseResults`. Verify evidence links, scope, observed build identities, consent and cleanup. Reject missing or stale evidence and distinguish incompatible from untested. Require 052 evidence when applicable.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/qualify-release.test.ts` reproduce FR-003. Given a required case lacks evidence or a destructive regression appears, exercise the case where the release decision is requested. Assert that the pairing stays unqualified and identifies the failing case and recovery owner.
- [ ] T007 [US2] In `docs/RELEASE_QUALIFICATION.md` complete FR-003 and FR-004. Record the signed candidate, verified install through uninstall trace, all residual limitations and the owner decision. Update docs/README.md. Keep live release blocked on any unproved required guarantee.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/qualify-release.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Version-specific verdicts

- [ ] T009 [US3] In `tests/qualify-release.test.ts` add the SC-004 regression. Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `docs/RELEASE_QUALIFICATION.md` and its owning operation in `scripts/qualify-release.ts`. Changing either host build or the signed candidate invalidates the prior compatibility decision for that combination.

## Verification and handoff

- [ ] T011 Run `specs/056-qualify-release/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25 in `specs/056-qualify-release/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
