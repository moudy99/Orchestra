# 043 · Rebuild one consistent run view

**Feature branch** `043-project-run-events` · W12b · A03, A14, A21 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run observer, I want to see a consistent revision and active assignment after reconnecting while multiple agents report.

## User scenarios and testing

### US1 · Rebuild one consistent run view (P1)

**Why first** — Both changes appear once in order with the same revision across every view. This is the minimum useful outcome.

**Independent test** — Given a snapshot ends at sequence 40, when 42 arrives before 41 and 41 is later replayed, verify that both changes appear once in order with the same revision across every view.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the cursor expires or two payloads disagree at the same sequence, when the client reconnects, verify that later updates are held until a verified snapshot replaces the inconsistent view.

### US3 · Cursor expiration (P2)

**Independent test** — Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.

## Functional requirements

- **FR-001** · The run observer must be able to see a consistent revision and active assignment after reconnecting while multiple agents report.
- **FR-002** · When 42 arrives before 41 and 41 is later replayed, the observable result must be that both changes appear once in order with the same revision across every view.
- **FR-003** · Handle the case where the cursor expires or two payloads disagree at the same sequence. When the client reconnects, ensure that later updates are held until a verified snapshot replaces the inconsistent view.
- **FR-004** · Make the disposition inspectable by the authorized run observer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · If the saved sequence is no longer available, all views must replace their stale state together without replaying a user command.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent cursor expiration check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No mutation of the event journal, durable retry policy or host-specific UI styling.

**Key record** — ViewCursor, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
