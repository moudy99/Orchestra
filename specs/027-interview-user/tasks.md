# Tasks · Clarify requirements across drafts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 007-approve-scope, 011-scope-handoffs, 016-control-run, 022-bind-roles. Record available evidence and baseline behavior in `specs/027-interview-user/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/027-interview-user/contracts/behavior.md` in `tests/interview-user.test.ts` and exercise the existing public boundary first.

## US1 · Clarify requirements across drafts

- [ ] T003 [US1] Add a failing example in `tests/interview-user.test.ts` for FR-001 and FR-002. Assert that D2 shows the new criterion, what changed and no repeated question about uniqueness.
- [ ] T004 [US1] In `src/domain/requirements.ts` implement FR-001 against `data-model.md` → `Draft.criteria`. Distinguish answered items, unresolved decisions and explicit assumptions. Compare criteria by stable ID and produce added, changed and removed sets. Keep questions for the user separate from agent reports.
- [ ] T005 [US1] In `src/application/interview.ts` implement FR-002 and enforce `data-model.md` → `Draft.criteria`. Provide the Analyst with the original request, allowed context and prior answers. Persist requirements.md per visit. Atomically supersede the previous question when the new draft is linked.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/interview-user.test.ts` reproduce FR-003. Given an earlier tab presents D1 after D2 was issued, exercise the case where I answer the obsolete question. Assert that D2 remains current and no approval or planning action is accepted.
- [ ] T007 [US2] In `src/application/answer.ts` complete FR-003 and FR-004. Route approve and revise through the trusted decision. Reject a stale digest, blank feedback or unresolved scope. Recover the same question after reopening and apply visit limits to repeated interviews.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/interview-user.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Change visibility

- [ ] T009 [US3] In `tests/interview-user.test.ts` add the SC-004 regression. Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/answer.ts` and its owning operation in `src/application/interview.ts`. When a criterion disappears between drafts the user must see the removal before approval. A previous answer cannot silently approve the new scope.

## Verification and handoff

- [ ] T011 Run `specs/027-interview-user/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A04, A05 in `specs/027-interview-user/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
