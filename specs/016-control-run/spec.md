# 016 · Pause, resume and cancel safely

**Feature branch** `016-control-run` · W04c · A08, A14 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to stop new work immediately while retaining an accurate account of unfinished operations.

## User scenarios and testing

### US1 · Pause, resume and cancel safely (P1)

**Why first** — Completed evidence is retained and only missing eligible work resumes. This is the minimum useful outcome.

**Independent test** — Given two testers are active, when the owner pauses and resumes after they settle, verify that completed evidence is retained and only missing eligible work resumes.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a writer is still running, when cancellation races a late success and a resume, verify that no new work is scheduled and cancellation completes only after effects are reconciled.

### US3 · Stop takes precedence (P2)

**Independent test** — Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.

## Functional requirements

- **FR-001** · The run owner must be able to stop new work immediately while retaining an accurate account of unfinished operations.
- **FR-002** · When the owner pauses and resumes after they settle, the observable result must be that completed evidence is retained and only missing eligible work resumes.
- **FR-003** · Handle the case where a writer is still running. When cancellation races a late success and a resume, ensure that no new work is scheduled and cancellation completes only after effects are reconciled.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A pending cancellation takes priority over a concurrent resume. An unsettled writer remains visible until its outcome is known.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent stop takes precedence check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No removal of user files, termination of unrelated sessions or forced lease transfer.

**Key record** — Barrier, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
