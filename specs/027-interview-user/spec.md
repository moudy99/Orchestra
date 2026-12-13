# 027 · Clarify requirements across drafts

**Feature branch** `027-interview-user` · W07a · A04, A05 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a request owner, I want to answer focused questions and compare revisions before giving the team approval.

## User scenarios and testing

### US1 · Clarify requirements across drafts (P1)

**Why first** — D2 shows the new criterion, what changed and no repeated question about uniqueness. This is the minimum useful outcome.

**Independent test** — Given D1 leaves collision handling open, when I answer that names must be unique within the project and request revision, verify that D2 shows the new criterion, what changed and no repeated question about uniqueness.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given an earlier tab presents D1 after D2 was issued, when I answer the obsolete question, verify that D2 remains current and no approval or planning action is accepted.

### US3 · Change visibility (P2)

**Independent test** — Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

## Functional requirements

- **FR-001** · The request owner must be able to answer focused questions and compare revisions before giving the team approval.
- **FR-002** · When I answer that names must be unique within the project and request revision, the observable result must be that D2 shows the new criterion, what changed and no repeated question about uniqueness.
- **FR-003** · Handle the case where an earlier tab presents D1 after D2 was issued. When I answer the obsolete question, ensure that D2 remains current and no approval or planning action is accepted.
- **FR-004** · Make the disposition inspectable by the authorized request owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · When a criterion disappears between drafts the user must see the removal before approval. A previous answer cannot silently approve the new scope.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent change visibility check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No editing the codebase and no plan generation before approval.

**Key record** — Draft, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
