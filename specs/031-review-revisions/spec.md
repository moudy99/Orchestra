# 031 · Review and repair a changed revision

**Feature branch** `031-review-revisions` · W09a · A09, A12, A13 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want to see every new commit reviewed against the agreed baseline and each previously accepted issue checked again.

## User scenarios and testing

### US1 · Review and repair a changed revision (P1)

**Why first** — One correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing. This is the minimum useful outcome.

**Independent test** — Given H1 has R1 scored 8 and R2 scored 5, when the team fixes R1 in H2, verify that one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the H2 reviewer omits the R1 recheck or replays H1 clearance, when the team requests testing, verify that no test group starts and the missing recheck is named.

### US3 · Earlier fix regression (P2)

**Independent test** — Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

## Functional requirements

- **FR-001** · The developer must be able to see every new commit reviewed against the agreed baseline and each previously accepted issue checked again.
- **FR-002** · When the team fixes R1 in H2, the observable result must be that one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing.
- **FR-003** · Handle the case where the H2 reviewer omits the R1 recheck or replays H1 clearance. When the team requests testing, ensure that no test group starts and the missing recheck is named.
- **FR-004** · Make the disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A new finding that reopens an earlier defect must retain its prior attempts and evidence rather than silently clearing that defect.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent earlier fix regression check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No GitHub actions, automatic merges or bypass of the review gate.

**Key record** — ReviewRound, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
