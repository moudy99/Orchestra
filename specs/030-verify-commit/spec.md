# 030 · Verify one local implementation commit

**Feature branch** `030-verify-commit` · W08b · A08, A14, A15 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want to review an attributable change with check evidence and recover it after a lost acknowledgement.

## User scenarios and testing

### US1 · Verify one local implementation commit (P1)

**Why first** — Recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree. This is the minimum useful outcome.

**Independent test** — Given the leased Implementer supplies the authorized patch at H0, when the commit succeeds but its acknowledgement is lost, verify that recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a hook fails, an extra path is staged or another writer changes HEAD, when the operation reaches its final check, verify that no unverified revision is accepted and all pending user changes remain available.

### US3 · Changed tree proof (P2)

**Independent test** — Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

## Functional requirements

- **FR-001** · The developer must be able to review an attributable change with check evidence and recover it after a lost acknowledgement.
- **FR-002** · When the commit succeeds but its acknowledgement is lost, the observable result must be that recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree.
- **FR-003** · Handle the case where a hook fails, an extra path is staged or another writer changes HEAD. When the operation reaches its final check, ensure that no unverified revision is accepted and all pending user changes remain available.
- **FR-004** · Make the disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A commit with the expected parent but a different tree cannot count as the requested implementation.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent changed tree proof check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No remote publication or deleting failed work. Host commits and local commits must be mutually exclusive.

**Key record** — WriteIntent, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
