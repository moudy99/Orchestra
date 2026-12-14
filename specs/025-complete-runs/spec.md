# 025 · Complete a Full Team run and rebuild its view

**Feature branch** `025-complete-runs` · W09b, W12b · A03, A10–A12, A14–A17, A21 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a test lead, I want to coordinate independent testers and return every valid defect through planning, implementation and review. As a developer, I want to open a final report that explains what was delivered, tested, rejected or left uncertain. As a run observer, I want to see a consistent revision and active assignment after reconnecting while multiple agents report.

## User scenarios and testing

Each protection story (US2, US5, US8) requires the same operation to be safe under a conflicting or incomplete input.

### US1 · Run the Full Team correction journey (P1)

**Why first** — One correction produces H3, fresh review and three new reports at H3 before finalization. This is the minimum useful outcome.

**Independent test** — Given H2 passed review and three testers are required, when two testers report one valid bug and one reports a baseline issue, verify the FR-002 outcome.

### US2 · Protect the correction journey (P1)

**Independent test** — Given one tester is missing, an old H2 result arrives or Staff remains uncertain, when the other roles claim success, verify the FR-003 outcome.

### US3 · One tester is sufficient when selected (P2)

**Independent test** — Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

### US4 · Produce a verified final report (P1)

**Independent test** — Given the latest approved criteria all have verified H3 evidence, when the Reporter submits a summary, verify the FR-006 outcome.

### US5 · Protect completion (P1)

**Independent test** — Given a required report was removed or an accepted issue lacks affirmative recheck evidence, when the Reporter asks to complete, verify the FR-007 outcome.

### US6 · Historical integrity (P2)

**Independent test** — Remove a verified report after completion, reload and compare terminal event count, missing reference and absence of any automatic replacement.

### US7 · Rebuild one consistent run view (P1)

**Independent test** — Given a snapshot ends at sequence 40, when 42 arrives before 41 and 41 is later replayed, verify the FR-010 outcome.

### US8 · Hold an inconsistent view (P1)

**Independent test** — Given the cursor expires or two payloads disagree at the same sequence, when the client reconnects, verify the FR-011 outcome.

### US9 · Cursor expiration (P2)

**Independent test** — Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.

## Functional requirements

- **FR-001** · The test lead must be able to coordinate independent testers and return every valid defect through planning, implementation and review.
- **FR-002** · When two testers report one valid bug and one reports a baseline issue, one correction must produce H3, fresh review and three new reports at H3 before finalization.
- **FR-003** · When one tester is missing, an old H2 result arrives or Staff remains uncertain and the other roles claim success, no terminal success may appear and the unresolved evidence must be named.
- **FR-004** · A saved team requiring one tester must complete its join with that tester. A three-tester run must still require its original three members.
- **FR-005** · The developer must be able to open a final report that explains what was delivered, tested, rejected or left uncertain.
- **FR-006** · When the Reporter submits a summary, one final report must link each criterion, commit, test, advisory, rejected bug, model switch and limitation.
- **FR-007** · When a required report was removed or an accepted issue lacks affirmative recheck evidence and the Reporter asks to complete, completion must pause without a false success and identify the missing proof.
- **FR-008** · Removing evidence after completion must show that it is unavailable without changing the historical terminal decision.
- **FR-009** · The run observer must be able to see a consistent revision and active assignment after reconnecting while multiple agents report.
- **FR-010** · When 42 arrives before 41 and 41 is later replayed, both changes must appear once in order with the same revision across every view.
- **FR-011** · When the cursor expires or two payloads disagree at the same sequence and the client reconnects, later updates must be held until a verified snapshot replaces the inconsistent view.
- **FR-012** · If the saved sequence is no longer available, all views must replace their stale state together without replaying a user command.
- **FR-013** · Make each disposition inspectable by the authorized test lead, developer or run observer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

Check each result independently of the initiating action.

- **SC-001** · One controlled US1 run must satisfy every part of FR-002.
- **SC-002** · Two runs of US2 from the same start must both satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent one-tester check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006.
- **SC-005** · Two runs of US5 from the same start must both satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent historical integrity check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010.
- **SC-008** · Two runs of US8 from the same start must both satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent cursor expiration check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. The correction journey and final report use fixture integration first. A live pilot and final evidence export are separate. No publishing, destructive cleanup or fabricated usage estimates. No mutation of the event journal, durable retry policy or host-specific UI styling.

**Key records** — Journey, FinalIndex and ViewCursor, the evidence needed to distinguish the accepted and protected outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
