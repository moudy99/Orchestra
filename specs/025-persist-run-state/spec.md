# 025 · Persist the selected run journal

**Feature branch** `025-persist-run-state` · W04b · A07, A08, A14, A16 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a runtime maintainer, I want to resume the approved execution owner on the same evidence after an interruption.

## User scenarios and testing

### US1 · Persist the selected run journal (P1)

**Why first** — Restart restores the same receipt, cursor, counters and exactly one intent. This is the minimum useful outcome.

**Independent test** — Given a run has an open question, pending effect and linked artifact, when the selected owner shuts down immediately after committing the answer, verify that restart restores the same receipt, cursor, counters and exactly one intent.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a migration is interrupted or an unsupported newer schema is discovered, when the owner attempts to reopen, verify that writes stop and the last verified state remains recoverable.

### US3 · Recovery without notification (P2)

**Independent test** — Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.

## Functional requirements

- **FR-001** · The runtime maintainer must be able to resume the approved execution owner on the same evidence after an interruption.
- **FR-002** · When the selected owner shuts down immediately after committing the answer, the observable result must be that restart restores the same receipt, cursor, counters and exactly one intent.
- **FR-003** · Handle the case where a migration is interrupted or an unsupported newer schema is discovered. When the owner attempts to reopen, ensure that writes stop and the last verified state remains recoverable.
- **FR-004** · Make the disposition inspectable by the authorized runtime maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A restart must discover committed pending work even when the last notification was lost. Unsupported data must never be silently replaced.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent recovery without notification check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Production adapter work requires a positive owner proof. No fallback from a failed migration to an empty database.

**Key record** — JournalVersion, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
