# 020 · Bound correction rounds

**Feature branch** `020-bound-corrections` · W05c · A09, A11, A12 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to see which correction exhausted its allowance and why the team stopped.

## User scenarios and testing

### US1 · Bound correction rounds (P1)

**Why first** — One round is charged once and both issues receive one attempt. This is the minimum useful outcome.

**Independent test** — Given one review batch contains two required IDs with remaining allowance, when planning is requested and the same event is replayed, verify that one round is charged once and both issues receive one attempt.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a previously charged defect returns under an alias after restart, when a third attempt is requested for it, verify that the run pauses with its history and no new round or planning action is written.

### US3 · Shared exhaustion (P2)

**Independent test** — Use three prior review rounds and two QA rounds. Reject another QA round even when its category has room. Compare every counter before and after.

## Functional requirements

- **FR-001** · The run owner must be able to see which correction exhausted its allowance and why the team stopped.
- **FR-002** · When planning is requested and the same event is replayed, the observable result must be that one round is charged once and both issues receive one attempt.
- **FR-003** · Handle the case where a previously charged defect returns under an alias after restart. When a third attempt is requested for it, ensure that the run pauses with its history and no new round or planning action is written.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Alternating review and tester fixes must not reset the shared limit. Refusing a round must consume none of the remaining allowances.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent shared exhaustion check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Elapsed-time and step accounting use a separate decision. Product budgets do not apply to GitHub review jobs.

**Key record** — Correction, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
