# 032 · Upgrade, uninstall and qualify the Windows pilot

**Feature branch** `032-qualify-pilot` · W14b, W15a · A01–A25 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a Windows user, I want to update either application independently and recover a compatible configuration after an interrupted upgrade, and to remove owned integration files while deciding independently whether to retain my local reports. As a release maintainer, I want to make a supported-build decision from reproducible evidence before offering Orchestra to another developer.

## User scenarios and testing

Each protection story (US2, US5, US8) requires the same operation to be safe under a conflicting or incomplete input.

### US1 · Recover installation and upgrades (P1)

**Why first** — The FR-002 upgrade is the minimum useful outcome.

**Independent test** — Given an installed user has saved evidence and the host still supports registration, when Orchestra upgrades after a verified backup, verify the FR-002 outcome.

### US2 · Protect an upgrade (P1)

**Independent test** — Given T3 changes incompatibly or migration stops halfway, when the profile is reopened, verify the FR-003 outcome.

### US3 · Forward repair (P2)

**Independent test** — Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.

### US4 · Remove Orchestra without disturbing T3 (P1)

**Independent test** — Given a profile has an active session, a dirty worktree and saved reports, when I uninstall while keeping data and repeat the operation, verify the FR-006 outcome.

### US5 · Protect an uninstall (P1)

**Independent test** — Given a writer is unsettled or an owned location now points elsewhere, when uninstall reaches that resource, verify the FR-007 outcome.

### US6 · Keep data by default (P2)

**Independent test** — Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

### US7 · Qualify the first Windows pilot (P1)

**Independent test** — Given an authorized disposable project and signed candidate are available, when the pilot completes both correction paths, reconnects and removes Orchestra, verify the FR-010 outcome.

### US8 · Protect the release decision (P1)

**Independent test** — Given a required case lacks evidence or a destructive regression appears, when the release decision is requested, verify the FR-011 outcome.

### US9 · Version-specific verdicts (P2)

**Independent test** — Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.

## Functional requirements

- **FR-001** · The Windows user must be able to update either application independently and recover a compatible configuration after an interrupted upgrade.
- **FR-002** · When Orchestra upgrades after a verified backup, one contribution must remain and every retained report must open with its original digest.
- **FR-003** · When T3 changes incompatibly or migration stops halfway and the profile is reopened, new work must be suspended and recoverable data and ordinary chat preserved.
- **FR-004** · A recovery path must preserve newer evidence when a database rollback would erase work committed after activation.
- **FR-005** · The Windows user must be able to remove owned integration files while deciding independently whether to retain local reports.
- **FR-006** · When I uninstall while keeping data and repeat the operation, the control must be gone and my T3 session, reports, worktree and updater must survive.
- **FR-007** · When a writer is unsettled or an owned location now points elsewhere and uninstall reaches that resource, it must stop safely, leave unknown data intact and identify the remaining item.
- **FR-008** · Cancelling a data-removal choice must leave reports and their references readable independently of the integration.
- **FR-009** · The release maintainer must be able to make a supported-build decision from reproducible evidence before offering Orchestra to another developer.
- **FR-010** · When the pilot completes both correction paths, reconnects and removes Orchestra, the build pair must have attributable evidence for every required outcome and a documented rollback.
- **FR-011** · When a required case lacks evidence or a destructive regression appears and the release decision is requested, the pairing must stay unqualified and identify the failing case and recovery owner.
- **FR-012** · Changing either host build or the signed candidate invalidates the prior compatibility decision for that combination.
- **FR-013** · Make each disposition inspectable by the authorized Windows user or release maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

Check each result independently of the initiating action.

- **SC-001** · One controlled US1 run must satisfy every part of FR-002.
- **SC-002** · Two runs of US2 from the same start must both satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent forward repair check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006.
- **SC-005** · Two runs of US5 from the same start must both satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent keep data by default check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010.
- **SC-008** · Two runs of US8 from the same start must both satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent version-specific verdicts check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No background auto-update service or host downgrade. No deletion of T3 profiles, user repositories, active evidence or unrelated processes. This feature prepares a decision. It does not publish binaries, create a release or authorize paid activity.

**Key records** — Upgrade, Uninstall and Qualification, the evidence needed to distinguish the accepted and protected outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
