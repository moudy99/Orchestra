# 022 · Own and persist each run durably

**Feature branch** `022-own-runs` · W04b · A03, A04, A07, A08, A14, A16, A17, A21 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a runtime maintainer, I want one proven durable owner per run, a journal that resumes on the same evidence after an interruption and, only when the local owner is selected, a supported authenticated local channel to it.

## User scenarios and testing

### US1 · Verify a single durable execution owner (P1)

**Why first** — One plan per answer and one accountable owner per effect is the minimum useful outcome.

**Independent test** — FR-002 on a candidate that preserves receipts, events and pending work across restart.

### US2 · Refuse an unproven host (P1)

**Independent test** — FR-003 at startup on a host that cannot prove transactions, cross-run locking or user identity.

### US3 · Independent verdicts (P2)

**Independent test** — Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.

### US4 · Persist the selected run journal (P1)

**Why** — The approved owner resumes on the same evidence after an interruption.

**Independent test** — FR-006 on a run with an open question, pending effect and linked artifact.

### US5 · Keep the last verified journal (P1)

**Independent test** — FR-007 after an interrupted migration and after an unsupported newer schema.

### US6 · Recovery without notification (P2)

**Independent test** — Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.

### US7 · Connect a local owner when required (P1)

**Why** — The Windows maintainer reaches the per-user runner only through a supported authenticated local channel.

**Independent test** — FR-010 once the owner decision selected local execution and a verified T3 bridge exists.

### US8 · Refuse an untrusted connection (P1)

**Independent test** — FR-011 for a remote peer, an unsupported protocol, a forged actor and an oversized message.

### US9 · Transport fragmentation (P2)

**Independent test** — Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.

## Functional requirements

- **FR-001** · The runtime maintainer must be able to determine whether a run can resume safely on this host before enabling live execution.
- **FR-002** · When a committed answer and an interrupted effect are recovered, the answer must schedule a single plan and the effect must have one accountable owner.
- **FR-003** · When the host cannot prove transactions, cross-run locking or user identity and startup evaluates live execution, the unsupported route must stay disabled and a missing capability must be named.
- **FR-004** · Execution support must be recorded independently of the native composer verdict. A partial demonstration cannot establish live readiness.
- **FR-005** · The runtime maintainer must be able to resume the approved execution owner on the same evidence after an interruption.
- **FR-006** · When the selected owner shuts down immediately after committing the answer, restart must restore the same receipt, cursor, counters and exactly one intent.
- **FR-007** · When a migration is interrupted or an unsupported newer schema is discovered and the owner attempts to reopen, writes must stop and the last verified state must remain recoverable.
- **FR-008** · A restart must discover committed pending work even when the last notification was lost. Unsupported data must never be silently replaced.
- **FR-009** · The Windows maintainer must be able to communicate with the selected per-user runner only through a supported authenticated local channel.
- **FR-010** · When the client reconnects after an accepted command, the original receipt and missing events must be recovered without a second dispatch.
- **FR-011** · When a remote peer, unsupported protocol, forged actor or oversized message is presented and the connection attempts a command, no project data may be read and no work may be scheduled.
- **FR-012** · Splitting a valid message across reads must not create multiple commands. A rejected peer must see no private response.
- **FR-013** · Make each owner, journal and connection disposition inspectable by the authorized maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

Each check is made independently of the initiating action.

- **SC-001 to SC-009** · Each story check meets its requirement: US1, US4 and US7 in one controlled run; US2, US5 and US8 in two runs from the same start with zero unintended effects; US3, US6 and US9 on a fresh fixture and a repeat.
- **SC-010** · Original and reopened outcomes for US1, US2, US4, US5, US7 and US8 agree on subject and disposition. No credential or unrelated project content appears.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Composer feasibility is separate from execution ownership, and no new runner is installed. Live use of an adapter requires a positive owner proof. No fallback from a failed migration to an empty database. The local channel is conditional work only. Do not introduce an open web listener, second writable journal or new UI shell.

**Key records** — OwnerProof, JournalVersion and Frame, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
