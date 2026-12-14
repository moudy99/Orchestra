# 031 · Export and remove run records and install Orchestra

**Feature branch** `031-records-and-install` · W13b, W14a · A01, A02, A16, A17, A23, A24, A25 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to inspect exactly which evidence will leave the local run directory before creating a portable copy, and to delete eligible local run data while retaining shared evidence, active work and my repository. As a Windows user, I want to install a separately signed Orchestra package and see one action in the original T3 application.

## User scenarios and testing

Each protection story (US2, US5, US8) requires the same operation to be safe under a conflicting or incomplete input.

### US1 · Preview a redacted run export (P1)

**Why first** — The manifest matches the exported bytes and contains only approved relative references. This is the minimum useful outcome.

**Independent test** — Given the selected run has private paths, synthetic tokens and attachments, when I preview and confirm the redacted export, verify that the manifest matches the exported bytes and contains only approved relative references.

### US2 · Protect an approved export (P1)

**Independent test** — Given a selected report changes after preview or I cancel, when the export would write its destination, verify that no unapproved bundle is created and a new preview is required.

### US3 · Export collision (P2)

**Independent test** — Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

### US4 · Remove selected inactive history (P1)

**Independent test** — Given an inactive run shares one artifact with an active run, when I confirm removal of the inactive history, verify that only its exclusive owned evidence is removed and the shared artifact still verifies.

### US5 · Protect a removal preview (P1)

**Independent test** — Given a selected run becomes active or a directory is redirected after preview, when I confirm the old selection, verify that cleanup stops before touching protected files and the changed inventory is shown.

### US6 · Cleanup interruption (P2)

**Independent test** — Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

### US7 · Install Orchestra once per user (P1)

**Independent test** — Given a supported clean Windows profile has existing chat history, when I run the installer twice and restart T3, verify that one action appears, the original chat works and my sessions and updater stay intact.

### US8 · Protect an installation (P1)

**Independent test** — Given signature validation fails or the connected host pairing is unsupported, when I attempt installation, verify that no registration or T3 file changes occur and a compatibility report explains the stop.

### US9 · Interrupted registration (P2)

**Independent test** — Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

## Functional requirements

- **FR-001** · The project owner must be able to inspect exactly which evidence will leave the local run directory before creating a portable copy.
- **FR-002** · When I preview and confirm the redacted export, the observable result must be that the manifest matches the exported bytes and contains only approved relative references.
- **FR-003** · Handle the case where a selected report changes after preview or I cancel. When the export would write its destination, ensure that no unapproved bundle is created and a new preview is required.
- **FR-004** · A destination that appears after confirmation must never be overwritten silently.
- **FR-005** · The project owner must be able to delete eligible local run data while retaining shared evidence, active work and the repository.
- **FR-006** · When I confirm removal of the inactive history, the observable result must be that only its exclusive owned evidence is removed and the shared artifact still verifies.
- **FR-007** · Handle the case where a selected run becomes active or a directory is redirected after preview. When I confirm the old selection, ensure that cleanup stops before touching protected files and the changed inventory is shown.
- **FR-008** · Rerunning a partially completed removal must only finish the previously authorized inventory and preserve newly shared evidence.
- **FR-009** · The Windows user must be able to install a separately signed Orchestra package and see one action in the original T3 application.
- **FR-010** · When I run the installer twice and restart T3, the observable result must be that one action appears, the original chat works and my sessions and updater stay intact.
- **FR-011** · Handle the case where signature validation fails or the connected host pairing is unsupported. When I attempt installation, ensure that no registration or T3 file changes occur and a compatibility report explains the stop.
- **FR-012** · A repeated installer run must reconcile a previously registered action before attempting a second registration.
- **FR-013** · Make each disposition inspectable by the authorized project owner or Windows user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

Check each result independently of the initiating action.

- **SC-001** · One controlled US1 run must satisfy every part of FR-002.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent export collision check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent cleanup interruption check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent interrupted registration check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No upload, email, external sharing or automated publication of exports. No unattended expiry period, workspace deletion or account cleanup. No real installation, signing or distribution without separate authorization. Fixture manifests cannot establish compatibility.

**Key records** — ExportPreview, RemovalIntent and PackageManifest, the evidence needed to distinguish the accepted and protected outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
