# 026 · Connect a verified T3 assignment

**Feature branch** `026-connect-t3-agents` · W06a · A03, A04, A08, A13, A17 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to run an attributable specialist with the exact approved inputs and system instructions on a supported T3 connection.

## User scenarios and testing

### US1 · Connect a verified T3 assignment (P1)

**Why first** — Both thread identities and actual models are recorded and the report digest matches. This is the minimum useful outcome.

**Independent test** — Given two read-only roles use different verified bindings, when the second receives the first report, verify that both thread identities and actual models are recorded and the report digest matches.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given T3 retries an interrupted operation or an answer lacks authenticated ownership, when the adapter receives an ambiguous completion, verify that the run pauses for reconciliation and neither a repeated effect nor approval is accepted.

### US3 · Disconnect and retry (P2)

**Independent test** — Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.

## Functional requirements

- **FR-001** · The project owner must be able to run an attributable specialist with the exact approved inputs and system instructions on a supported T3 connection.
- **FR-002** · When the second receives the first report, the observable result must be that both thread identities and actual models are recorded and the report digest matches.
- **FR-003** · Handle the case where T3 retries an interrupted operation or an answer lacks authenticated ownership. When the adapter receives an ambiguous completion, ensure that the run pauses for reconciliation and neither a repeated effect nor approval is accepted.
- **FR-004** · Make the disposition inspectable by the authorized project owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A reconnect must correlate each trusted result with its original attempt. Unknown actual model identity cannot be displayed as verified.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent disconnect and retry check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No composer installation, credentials in snapshots or writable production agents.

**Key record** — HostTurn, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
