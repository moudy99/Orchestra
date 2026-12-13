# 029 · Prepare an isolated writable workspace

**Feature branch** `029-isolate-workspace` · W08a · A14, A15 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want to inspect the intended base and write scope while keeping my existing files untouched.

## User scenarios and testing

### US1 · Prepare an isolated writable workspace (P1)

**Why first** — One owned workspace opens at H0 and the original file remains byte-identical. This is the minimum useful outcome.

**Independent test** — Given the original project contains an unrelated dirty file, when an approved plan requests an isolated workspace at H0, verify that one owned workspace opens at H0 and the original file remains byte-identical.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a second run requests the same writable location or the parent moves, when the writer attempts to claim access, verify that the competing write is refused and existing work is preserved.

### US3 · Workspace identity (P2)

**Independent test** — Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

## Functional requirements

- **FR-001** · The developer must be able to inspect the intended base and write scope while keeping my existing files untouched.
- **FR-002** · When an approved plan requests an isolated workspace at H0, the observable result must be that one owned workspace opens at H0 and the original file remains byte-identical.
- **FR-003** · Handle the case where a second run requests the same writable location or the parent moves. When the writer attempts to claim access, ensure that the competing write is refused and existing work is preserved.
- **FR-004** · Make the disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Two paths leading to the same writable workspace must not grant two independent write leases.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent workspace identity check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Use a generated repository for tests. No push, reset, automatic stash or removal of user work.

**Key record** — Workspace, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
