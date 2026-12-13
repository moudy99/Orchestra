# Tasks · Follow specialists in the original chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 027-interview-user, 042-capture-request, 043-project-run-events. Record available evidence and baseline behavior in `specs/044-show-team-chat/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/044-show-team-chat/contracts/behavior.md` in `tests/show-team-chat.test.ts` and exercise the existing public boundary first.

## US1 · Follow specialists in the original chat

- [ ] T003 [US1] Add a failing example in `tests/show-team-chat.test.ts` for FR-001 and FR-002. Assert that the current attempt remains selected and each tester retains its own history and final response.
- [ ] T004 [US1] In `src/presentation/run/ChatActivity.tsx` implement FR-001 against `data-model.md` → `ChatActivity.actualModel`. Render ordered role activity and concise handoff cards. Distinguish requested and verified model. Show parallel badges, fallback reason and trusted thread links. Never expose private reasoning.
- [ ] T005 [US1] In `src/presentation/run/QuestionCard.tsx` implement FR-002 and enforce `data-model.md` → `ChatActivity.actualModel`. Display draft differences, unresolved blockers, approve and revise actions. Use the shared question ID, digest and expected version. Preserve feedback during conflict.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/show-team-chat.test.ts` reproduce FR-003. Given a second tab answers an open question, exercise the case where I submit the old card or reconnect. Assert that the stale action closes without another answer and my scroll and unsent feedback survive.
- [ ] T007 [US2] In `src/adapters/t3/surface.ts` complete FR-003 and FR-004. Bind to the supported original thread rendering mechanism. Preserve scroll, history and ordinary model choice. Test delayed messages, restored sessions and closing the card from another surface.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/show-team-chat.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Two surfaces, one answer

- [ ] T009 [US3] In `tests/show-team-chat.test.ts` add the SC-004 regression. Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/t3/surface.ts` and its owning operation in `src/presentation/run/QuestionCard.tsx`. Answering in Workflow must close the same pending question in Chat. A delayed Chat response must not reopen the card.

## Verification and handoff

- [ ] T011 Run `specs/044-show-team-chat/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A21 in `specs/044-show-team-chat/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
