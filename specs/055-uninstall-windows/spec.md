# 055 · Remove Orchestra without disturbing T3

**Feature branch** `055-uninstall-windows` · W14b · A23, A25 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a Windows user, I want to remove owned integration files while deciding independently whether to retain my local reports.

## User scenarios and testing

### US1 · Remove Orchestra without disturbing T3 (P1)

**Why first** — The control is gone and my T3 session, reports, worktree and updater survive. This is the minimum useful outcome.

**Independent test** — Given a profile has an active session, a dirty worktree and saved reports, when I uninstall while keeping data and repeat the operation, verify that the control is gone and my T3 session, reports, worktree and updater survive.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a writer is unsettled or an owned location now points elsewhere, when uninstall reaches that resource, verify that it stops safely, leaves unknown data intact and identifies the remaining item.

### US3 · Keep data by default (P2)

**Independent test** — Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

## Functional requirements

- **FR-001** · The Windows user must be able to remove owned integration files while deciding independently whether to retain my local reports.
- **FR-002** · When I uninstall while keeping data and repeat the operation, the observable result must be that the control is gone and my T3 session, reports, worktree and updater survive.
- **FR-003** · Handle the case where a writer is unsettled or an owned location now points elsewhere. When uninstall reaches that resource, ensure that it stops safely, leaves unknown data intact and identifies the remaining item.
- **FR-004** · Make the disposition inspectable by the authorized Windows user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Cancelling a data-removal choice must leave reports and their references readable independently of the integration.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent keep data by default check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No deletion of T3 profiles, user repositories, active evidence or unrelated processes.

**Key record** — Uninstall, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
