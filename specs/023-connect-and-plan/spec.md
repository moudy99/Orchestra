# 023 · Connect agents, clarify scope and plan work

**Feature branch** `023-connect-and-plan` · W06a, W07a, W07b · A03, A04, A05, A06, A08, A13, A17 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project and request owner, I want to run an attributable specialist with the exact approved inputs and system instructions on a supported T3 connection, answer focused questions and compare revisions before approving scope, and receive a versioned plan that covers each agreed outcome and required correction.

## User scenarios and testing

### US1 · Connect a verified T3 assignment (P1)

**Why first** — Both thread identities and actual models are recorded and the report digest matches. This is the minimum useful outcome.

**Independent test** — Given two read-only roles use different verified bindings, when the second receives the first report, verify that both thread identities and actual models are recorded and the report digest matches.

### US2 · Refuse an ambiguous completion (P1)

**Independent test** — Given T3 retries an interrupted operation or an answer lacks authenticated ownership, when the adapter receives an ambiguous completion, verify that the run pauses for reconciliation and neither a repeated effect nor approval is accepted.

### US3 · Disconnect and retry (P2)

**Independent test** — Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.

### US4 · Clarify requirements across drafts (P1)

**Why** — The request owner approves only a revision they have compared.

**Independent test** — Given D1 leaves collision handling open, when I answer that names must be unique within the project and request revision, verify that D2 shows the new criterion, what changed and no repeated question about uniqueness.

### US5 · Refuse an obsolete answer (P1)

**Independent test** — Given an earlier tab presents D1 after D2 was issued, when I answer the obsolete question, verify that D2 remains current and no approval or planning action is accepted.

### US6 · Change visibility (P2)

**Independent test** — Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

### US7 · Turn approved scope into a plan (P1)

**Why** — The request owner sees which changes implement each outcome and correction.

**Independent test** — Given C1 through C3 are approved on H0 and only R1 requires a fix, when Planner submits ordered work with checks and undo steps, verify that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.

### US8 · Refuse an invalid plan (P1)

**Independent test** — Given a task depends on itself, omits R1 or expands scope, when Planner attempts to finalize the plan, verify that the prior plan and approved draft survive and implementation remains blocked.

### US9 · Exact correction coverage (P2)

**Independent test** — Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.

## Functional requirements

- **FR-001** · The project owner must be able to run an attributable specialist with the exact approved inputs and system instructions on a supported T3 connection.
- **FR-002** · When the second role receives the first report, both thread identities and actual models must be recorded and the report digest must match.
- **FR-003** · When T3 retries an interrupted operation or an answer lacks authenticated ownership and the adapter receives an ambiguous completion, the run must pause for reconciliation and neither a repeated effect nor approval may be accepted.
- **FR-004** · A reconnect must correlate each trusted result with its original attempt. Unknown actual model identity cannot be displayed as verified.
- **FR-005** · The request owner must be able to answer focused questions and compare revisions before giving the team approval.
- **FR-006** · When I answer that names must be unique within the project and request revision, D2 must show the new criterion, what changed and no repeated question about uniqueness.
- **FR-007** · When an earlier tab presents D1 after D2 was issued and I answer the obsolete question, D2 must remain current and no approval or planning action may be accepted.
- **FR-008** · When a criterion disappears between drafts the user must see the removal before approval. A previous answer cannot silently approve the new scope.
- **FR-009** · The request owner must be able to receive a versioned plan explaining which changes implement each agreed outcome and each required correction.
- **FR-010** · When Planner submits ordered work with checks and undo steps, each criterion must be mapped, R1 must be required once and advisory R2 must be visible outside required work.
- **FR-011** · When a task depends on itself, omits R1 or expands scope and Planner attempts to finalize the plan, the prior plan and approved draft must survive and implementation must remain blocked.
- **FR-012** · An advisory finding may be visible for context but must not become mandatory implementation work.
- **FR-013** · Make each host turn, draft and plan disposition inspectable by the authorized owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

Each check is made independently of the initiating action.

- **SC-001** · One controlled US1 run meets every part of FR-002.
- **SC-002** · Two US2 runs from the same start both meet FR-003 with zero unintended effects.
- **SC-003** · The US3 check meets FR-004 on a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run meets every part of FR-006.
- **SC-005** · Two US5 runs from the same start both meet FR-007 with zero unintended effects.
- **SC-006** · The US6 check meets FR-008 on a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run meets every part of FR-010.
- **SC-008** · Two US8 runs from the same start both meet FR-011 with zero unintended effects.
- **SC-009** · The US9 check meets FR-012 on a fresh fixture and a repeat.
- **SC-010** · Original and reopened outcomes for US1, US2, US4, US5, US7 and US8 agree on subject and disposition. No credential or unrelated project content appears.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No composer installation, credentials in snapshots or writable production agents. No editing the codebase and no plan generation before approval. No execution of planned commands, Git edits or automatic user consent.

**Key records** — HostTurn, Draft and Plan, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
