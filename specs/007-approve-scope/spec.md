# 007 · Approve one requirements draft

**Feature branch** `007-approve-scope` · W02a · A04, A05, A07 · 2026-12-13 · Offline implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a request owner, I want to approve only the exact draft they read or send it back with feedback, so an accidental retry never starts a second plan.

## User scenarios and testing

### US1 · Approve one requirements draft (P1)

**Why first** — One planning action is reserved and both replies identify it. This is the minimum useful outcome.

**Independent test** — Given open Q2 for D2 at version 8 with no unresolved questions, when the owner approves twice with the same request, verify that one planning action is reserved and both replies identify it.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a second tab still shows D1 or a report claims approval, when that answer arrives after D2 replaced D1, verify that Q2 stays open, no action is reserved and the owner can still revise D2.

### US3 · Revision feedback (P2)

**Independent test** — Race different request keys at version 8. Commit one answer and reject the stale loser. Inject failure after reserving the action and require a complete rollback.

## Functional requirements

- **FR-001** · The request owner must be able to approve only the exact draft I read or send it back with feedback, so an accidental retry never starts a second plan.
- **FR-002** · When the owner approves twice with the same request, the observable result must be that one planning action is reserved and both replies identify it.
- **FR-003** · Handle the case where a second tab still shows D1 or a report claims approval. When that answer arrives after D2 replaced D1, ensure that Q2 stays open, no action is reserved and the owner can still revise D2.
- **FR-004** · Make the disposition inspectable by the authorized request owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Reject whitespace-only revision requests. A valid revision closes Q2 and opens one Analyst visit without approving D2.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent revision feedback check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Actual Planner dispatch, persistent storage and T3 authentication are separate features.

**Key record** — Answer, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
