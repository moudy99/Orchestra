# Tasks · Connect a local owner when required

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 024-select-run-owner, 025-persist-run-state. Record available evidence and baseline behavior in `specs/052-bridge-local-owner/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/052-bridge-local-owner/contracts/behavior.md` in `tests/bridge-local-owner.test.ts` and exercise the existing public boundary first.

## US1 · Connect a local owner when required

- [ ] T003 [US1] Add a failing example in `tests/bridge-local-owner.test.ts` for FR-001 and FR-002. Assert that the original receipt and missing events are recovered without a second dispatch.
- [ ] T004 [US1] In `src/adapters/windows/frames.ts` implement FR-001 against `data-model.md` → `Frame.protocol`. Bound incoming messages before allocation. Decode four-byte little-endian length plus strict UTF-8 JSON up to 1 MiB. Test partial reads, combined frames, malformed encoding and truncated payloads.
- [ ] T005 [US1] In `src/adapters/windows/bridge.ts` implement FR-002 and enforce `data-model.md` → `Frame.protocol`. Require supported host bridging, a local-only per-user pipe, access checks and verified session identity. Recheck project authorization per request, revoke streams on disconnect and transfer artifacts by bounded ID reads.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/bridge-local-owner.test.ts` reproduce FR-003. Given a remote peer, unsupported protocol, forged actor or oversized message is presented, exercise the case where the connection attempts a command. Assert that no project data is read and no work is scheduled.
- [ ] T007 [US2] In `src/entrypoints/local.ts` complete FR-003 and FR-004. Wire a single per-user owner with the existing command, snapshot, receipt and subscription boundaries. Bound replay buffers and refresh on gaps. Skip this feature entirely if host durability qualifies.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/bridge-local-owner.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Transport fragmentation

- [ ] T009 [US3] In `tests/bridge-local-owner.test.ts` add the SC-004 regression. Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/entrypoints/local.ts` and its owning operation in `src/adapters/windows/bridge.ts`. Splitting a valid message across reads must not create multiple commands. A rejected peer must see no private response.

## Verification and handoff

- [ ] T011 Run `specs/052-bridge-local-owner/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A07, A14, A17, A21 in `specs/052-bridge-local-owner/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
