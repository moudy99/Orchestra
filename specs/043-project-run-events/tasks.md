# Tasks · Rebuild one consistent run view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 013-journal-transitions, 015-accept-results, 026-connect-t3-agents. Record available evidence and baseline behavior in `specs/043-project-run-events/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/043-project-run-events/contracts/behavior.md` in `tests/project-run-events.test.ts` and exercise the existing public boundary first.

## US1 · Rebuild one consistent run view

- [ ] T003 [US1] Add a failing example in `tests/project-run-events.test.ts` for FR-001 and FR-002. Assert that both changes appear once in order with the same revision across every view.
- [ ] T004 [US1] In `src/application/views.ts` implement FR-001 against `data-model.md` → `ViewCursor.sequence`. Reduce committed batches into a read-only snapshot. Group by visit and attempt. Project terminal state, questions, active model identities and counters. Ignore exact repeats and flag conflicting duplicates.
- [ ] T005 [US1] In `src/application/subscribe.ts` implement FR-002 and enforce `data-model.md` → `ViewCursor.sequence`. Acquire a snapshot and buffered changes without a subscription gap. Resume after its high-water mark. Fetch missing ranges, bound the queue and replace the snapshot on overflow or expired history.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/project-run-events.test.ts` reproduce FR-003. Given the cursor expires or two payloads disagree at the same sequence, exercise the case where the client reconnects. Assert that later updates are held until a verified snapshot replaces the inconsistent view.
- [ ] T007 [US2] In `src/adapters/t3/subscriptions.ts` complete FR-003 and FR-004. Share one subscription per project and run. Dispose on access loss or project switch. Prevent ephemeral tokens or late superseded events from changing a committed decision.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/project-run-events.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Cursor expiration

- [ ] T009 [US3] In `tests/project-run-events.test.ts` add the SC-004 regression. Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/t3/subscriptions.ts` and its owning operation in `src/application/subscribe.ts`. If the saved sequence is no longer available, all views must replace their stale state together without replaying a user command.

## Verification and handoff

- [ ] T011 Run `specs/043-project-run-events/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A14, A21 in `specs/043-project-run-events/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
