# Tasks · 001 T3 integration feasibility

## Baseline

- [x] T001 [US1] Record the initial installed version and release-source references in research.md (FR01).
- [x] T002 [US2] Supply an offline Full Team reference run and boundary tests. This establishes expected behavior only.
- [ ] T003 [US1] Recheck installed client/server versions and current matching tags. Fill the evidence table in research.md with composer API and registration findings (FR01, FR03).
- [ ] T004 [US1] Record baseline in a disposable Windows profile, including host state and a normal chat smoke check (FR02).

## Capability experiments

- [ ] T005 [US1] Investigate supported registration against the bundled composer. Record supported, unsupported or inconclusive and the evidence. Stop this path if unsupported (FR03).
- [ ] T006 [US3] Compare the ACP picker and trusted frontend as explicit alternatives, documenting any unavailable or unauthorized live tests (FR03).
- [ ] T007 [US2] Build a two-role mock fixture with distinct models and verify ordered handoff and identity against an available test surface (FR04).
- [ ] T008 [US2] Test duplicate delivery, stale events, cancellation, denial and recovery. Assert no repeated writes (FR05).
- [ ] T009 [US1] Test removal and host-version mismatch on the disposable environment. Record observed data preservation (FR02).

## Decision

- [ ] T010 [US3] Record evidence, execution ownership and fallback tradeoffs in docs/ARCHITECTURE.md. Request an owner choice if the original UX needs to change (FR06).
- [ ] T011 [US3] Run npm run check, npm run demo and Spec Kit prerequisites. Update docs/HANDOFF.md and identify the next independent task.

T003 precedes the host tests. T007 may start with synthetic fixtures independently. Desktop checks require an isolated environment. A blocked experiment stays open with a reason. Never mark a real-host test complete from an offline fixture.
