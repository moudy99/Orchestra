# 023 · Switch models on proven capacity loss

**Feature branch** `023-fallback-models` · W06b · A03, A13, A17 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to continue only the affected assignment on an authorized alternate when its model reaches capacity.

## User scenarios and testing

### US1 · Switch models on proven capacity loss (P1)

**Why first** — One new attempt receives the same approved input digests and the change is attributed. This is the minimum useful outcome.

**Independent test** — Given the primary is out of quota and the first alternate resolves to the same binding, when a second distinct authorized model is available, verify that one new attempt receives the same approved input digests and the change is attributed.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the primary was denied a tool or its write is uncertain, when a fallback is considered, verify that no alternate receives data and the run shows the precise recovery action.

### US3 · Exhausted alternatives (P2)

**Independent test** — Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

## Functional requirements

- **FR-001** · The run owner must be able to continue only the affected assignment on an authorized alternate when its model reaches capacity.
- **FR-002** · When a second distinct authorized model is available, the observable result must be that one new attempt receives the same approved input digests and the change is attributed.
- **FR-003** · Handle the case where the primary was denied a tool or its write is uncertain. When a fallback is considered, ensure that no alternate receives data and the run shows the precise recovery action.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Stop with a visible capacity reason when all permitted alternatives are used. A change of provider must never erase attempt history.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent exhausted alternatives check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No silent provider substitution, expanded access or retry after an unknown charge.

**Key record** — Fallback, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
