# 024 · Verify a single durable execution owner

**Feature branch** `024-select-run-owner` · W04b · A03, A07, A08, A14 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a runtime maintainer, I want to determine whether a run can resume safely on this host before enabling live execution.

## User scenarios and testing

### US1 · Verify a single durable execution owner (P1)

**Why first** — The answer schedules a single plan and the effect has one accountable owner. This is the minimum useful outcome.

**Independent test** — Given a candidate preserves receipts, events and pending work across restart, when a committed answer and an interrupted effect are recovered, verify that the answer schedules a single plan and the effect has one accountable owner.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the host cannot prove transactions, cross-run locking or user identity, when startup evaluates live execution, verify that the unsupported route stays disabled and a missing capability is named.

### US3 · Independent verdicts (P2)

**Independent test** — Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.

## Functional requirements

- **FR-001** · The runtime maintainer must be able to determine whether a run can resume safely on this host before enabling live execution.
- **FR-002** · When a committed answer and an interrupted effect are recovered, the observable result must be that the answer schedules a single plan and the effect has one accountable owner.
- **FR-003** · Handle the case where the host cannot prove transactions, cross-run locking or user identity. When startup evaluates live execution, ensure that the unsupported route stays disabled and a missing capability is named.
- **FR-004** · Make the disposition inspectable by the authorized runtime maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Execution support must be recorded independently of the native composer verdict. A partial demonstration cannot establish live readiness.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent independent verdicts check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Separate composer feasibility from execution ownership. This investigation does not install a new runner.

**Key record** — OwnerProof, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
