# 033 · Produce a verified final report

**Feature branch** `033-finalize-run` · W09b · A10, A11, A16, A17 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want to open a final report that explains what was delivered, tested, rejected or left uncertain.

## User scenarios and testing

### US1 · Produce a verified final report (P1)

**Why first** — One final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation. This is the minimum useful outcome.

**Independent test** — Given the latest approved criteria all have verified H3 evidence, when the Reporter submits a summary, verify that one final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a required report was removed or an accepted issue lacks affirmative recheck evidence, when the Reporter asks to complete, verify that completion pauses without a false success and identifies the missing proof.

### US3 · Historical integrity (P2)

**Independent test** — Remove a verified report after completion, reload and compare terminal event count, missing reference and absence of any automatic replacement.

## Functional requirements

- **FR-001** · The developer must be able to open a final report that explains what was delivered, tested, rejected or left uncertain.
- **FR-002** · When the Reporter submits a summary, the observable result must be that one final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation.
- **FR-003** · Handle the case where a required report was removed or an accepted issue lacks affirmative recheck evidence. When the Reporter asks to complete, ensure that completion pauses without a false success and identifies the missing proof.
- **FR-004** · Make the disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Removing evidence after completion must show that it is unavailable without changing the historical terminal decision.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent historical integrity check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No publishing, destructive cleanup or fabricated usage estimates.

**Key record** — FinalIndex, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
