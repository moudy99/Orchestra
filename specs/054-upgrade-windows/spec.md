# 054 · Recover installation and upgrades

**Feature branch** `054-upgrade-windows` · W14b · A02, A08, A24 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a Windows user, I want to update either application independently and recover a compatible configuration after an interrupted upgrade.

## User scenarios and testing

### US1 · Recover installation and upgrades (P1)

**Why first** — One contribution remains and every retained report opens with its original digest. This is the minimum useful outcome.

**Independent test** — Given an installed user has saved evidence and the host still supports registration, when Orchestra upgrades after a verified backup, verify that one contribution remains and every retained report opens with its original digest.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given T3 changes incompatibly or migration stops halfway, when the profile is reopened, verify that new work is suspended and recoverable data and ordinary chat are preserved.

### US3 · Forward repair (P2)

**Independent test** — Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.

## Functional requirements

- **FR-001** · The Windows user must be able to update either application independently and recover a compatible configuration after an interrupted upgrade.
- **FR-002** · When Orchestra upgrades after a verified backup, the observable result must be that one contribution remains and every retained report opens with its original digest.
- **FR-003** · Handle the case where T3 changes incompatibly or migration stops halfway. When the profile is reopened, ensure that new work is suspended and recoverable data and ordinary chat are preserved.
- **FR-004** · Make the disposition inspectable by the authorized Windows user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A recovery path must preserve newer evidence when a database rollback would erase work committed after activation.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent forward repair check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No background auto-update service or host downgrade.

**Key record** — Upgrade, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
