# 042 · Submit exactly one team request

**Feature branch** `042-capture-request` · W12a · A01, A07, A20 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a T3 user, I want to see the selected revision, agent bindings and write scope before starting a run from the composer.

## User scenarios and testing

### US1 · Submit exactly one team request (P1)

**Why first** — One run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance. This is the minimum useful outcome.

**Independent test** — Given Orchestra is ready with approved inputs, when I send twice during a lost response, verify that one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a model is unavailable or the user switches threads during preflight, when the stale confirmation arrives, verify that no work starts against the wrong project and unsent edits remain recoverable.

### US3 · Composition keys (P2)

**Independent test** — Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

## Functional requirements

- **FR-001** · The T3 user must be able to see the selected revision, agent bindings and write scope before starting a run from the composer.
- **FR-002** · When I send twice during a lost response, the observable result must be that one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance.
- **FR-003** · Handle the case where a model is unavailable or the user switches threads during preflight. When the stale confirmation arrives, ensure that no work starts against the wrong project and unsent edits remain recoverable.
- **FR-004** · Make the disposition inspectable by the authorized T3 user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Composing text or creating a newline must not submit work. Only a deliberate Send may claim the draft.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent composition keys check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No changes to ordinary T3 input handling while off and no implicit cancellation when changing mode.

**Key record** — Submission, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
