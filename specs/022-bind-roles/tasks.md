# Tasks · Resolve role permissions and prompts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 011-scope-handoffs, 012-start-run. Record available evidence and baseline behavior in `specs/022-bind-roles/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/022-bind-roles/contracts/behavior.md` in `tests/bind-roles.test.ts` and exercise the existing public boundary first.

## US1 · Resolve role permissions and prompts

- [ ] T003 [US1] Add a failing example in `tests/bind-roles.test.ts` for FR-001 and FR-002. Assert that each assignment displays its own effective model, prompt source and allowed tools.
- [ ] T004 [US1] In `src/adapters/t3/models.ts` implement FR-001 against `data-model.md` → `Binding.skillDigests`. Read a supplied capability inventory. Resolve instance and model by stable IDs and supported options. Reject missing model slots, unknown options and unresolved bindings.
- [ ] T005 [US1] In `src/domain/binding.ts` implement FR-002 and enforce `data-model.md` → `Binding.skillDigests`. Apply assignment overrides over role defaults. Intersect project policy, user grants, host capabilities, role ceiling and skill requirements. Never promote brief text to a system prompt.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/bind-roles.test.ts` reproduce FR-003. Given the host cannot deliver the system prompt or a skill requests a forbidden tool, exercise the case where the role is checked. Assert that the unmet capability is visible and no project context is sent.
- [ ] T007 [US2] In `src/application/preflight.ts` complete FR-003 and FR-004. Resolve versioned AGENT.md, SYSTEM.md and scoped skill bytes from the approved library. Freeze effective digests and show grants before dispatch. Recheck revocation before every send.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/bind-roles.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Step isolation

- [ ] T009 [US3] In `tests/bind-roles.test.ts` add the SC-004 regression. Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/preflight.ts` and its owning operation in `src/domain/binding.ts`. Changing the validation assignment must not change the scoring assignment or grant either of them additional tools.

## Verification and handoff

- [ ] T011 Run `specs/022-bind-roles/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A17 in `specs/022-bind-roles/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
