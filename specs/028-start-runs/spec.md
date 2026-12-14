# 028 · Recover drafts and start runs from the composer

**Feature branch** `028-start-runs` · W11b–W12a · A01, A02, A07, A18, A20 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author and T3 user, I want to leave a partially built team, restore my draft and preview the route before publishing, toggle Orchestra in the original T3 composer and return from workflow selection without losing my draft, and see the selected revision, agent bindings and write scope before exactly one run starts.

## User scenarios and testing

### US1 · Recover unfinished editor work (P1)

**Why first** — Edit 8 remains dirty and can be restored or discarded explicitly. This is the minimum useful outcome.

**Independent test** — Given a save for edit 7 is in flight, when I make edit 8, receive the earlier reply and reload, verify FR-002.

### US2 · Preserve both versions on conflict (P1)

**Why required** — Each operation must be safe under a conflicting or incomplete input. US5 and US8 apply the same rule.

**Independent test** — Given a second window published a new parent while I was editing, when I return using Back and try to publish, verify FR-003.

### US3 · Stale save responses (P2)

**Independent test** — Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

### US4 · Register Orchestra beside the model picker (P1)

**Independent test** — Given an existing thread contains text, attachments and a chosen model, when I open Orchestra, choose Full Team or create a flow, then switch it off, verify FR-006.

### US5 · Survive an unsupported host (P1)

**Independent test** — Given the host build changes or registration is unsupported, when I reopen an existing and a new thread, verify FR-007.

### US6 · Project switch (P2)

**Independent test** — Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

### US7 · Submit exactly one team request (P1)

**Independent test** — Given Orchestra is ready with approved inputs, when I send twice during a lost response, verify FR-010.

### US8 · Refuse a stale start (P1)

**Independent test** — Given a model is unavailable or the user switches threads during preflight, when the stale confirmation arrives, verify FR-011.

### US9 · Composition keys (P2)

**Independent test** — Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

## Functional requirements

- **FR-001** · The workflow author must be able to leave a partially built team, restore the draft and preview the route before publishing.
- **FR-002** · When I make edit 8 while the edit 7 save is in flight, receive the earlier reply and reload, edit 8 must remain dirty and be restorable or discardable explicitly.
- **FR-003** · When a second window published a new parent while I was editing and I return using Back and try to publish, a comparison must preserve both versions and offer reapplication or a separate copy.
- **FR-004** · An older save failure received after a successful newer save must not make the current draft dirty again.
- **FR-005** · The T3 user must be able to toggle Orchestra in the original T3 composer and return from workflow selection without losing the draft.
- **FR-006** · When I open Orchestra, choose Full Team or create a flow, then switch it off, one action must be present and the original text, focus, attachments and model must survive.
- **FR-007** · When the host build changes or registration is unsupported and I reopen an existing and a new thread, ordinary chat must still work and no alternate frontend may be installed.
- **FR-008** · Opting into Orchestra for one thread must not silently activate it in another project or intercept ordinary chat there.
- **FR-009** · The T3 user must be able to see the selected revision, agent bindings and write scope before starting a run from the composer.
- **FR-010** · When I send twice during a lost response, one run must start, ordinary chat must receive no duplicate and only the submitted draft may clear after acceptance.
- **FR-011** · When a model is unavailable or the user switches threads during preflight and the stale confirmation arrives, no work may start against the wrong project and unsent edits must remain recoverable.
- **FR-012** · Composing text or creating a newline must not submit work. Only a deliberate Send may claim the draft.
- **FR-013** · Make each draft, registration and submission disposition inspectable by the authorized user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent stale save responses check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent project switch check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent composition keys check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No provider requests or changes to active runs from the editor. No DOM injection, host patch, overlay, automatic frontend replacement or provider-only simulation of the button. No changes to ordinary T3 input handling while off and no implicit cancellation when changing mode.

**Key records** — EditorDraft, Contribution and Submission, the evidence needed to distinguish the accepted and refused outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
