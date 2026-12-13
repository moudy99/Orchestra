# 035 · Compile safe decisions and loops

**Feature branch** `035-compile-graph` · W10b · A18, A19 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to define branches, repeated steps and parallel testers with precise errors before starting.

## User scenarios and testing

### US1 · Compile safe decisions and loops (P1)

**Why first** — One deterministic route exists for every declared outcome and all successful paths include the required gates. This is the minimum useful outcome.

**Independent test** — Given a graph has approval, a review return with a finite budget and an exact tester join, when I validate it, verify that one deterministic route exists for every declared outcome and all successful paths include the required gates.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a return bypasses its counter, an input exists on only one branch or two writers overlap, when I validate the graph, verify that publication fails and identifies each affected node, port or edge.

### US3 · Counter bypass (P2)

**Independent test** — Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

## Functional requirements

- **FR-001** · The workflow author must be able to define branches, repeated steps and parallel testers with precise errors before starting.
- **FR-002** · When I validate it, the observable result must be that one deterministic route exists for every declared outcome and all successful paths include the required gates.
- **FR-003** · Handle the case where a return bypasses its counter, an input exists on only one branch or two writers overlap. When I validate the graph, ensure that publication fails and identifies each affected node, port or edge.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A loop with two ways back must be rejected when only one return consumes an allowance.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent counter bypass check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No specialized host scheduler and no canvas coordinates in routing decisions.

**Key record** — CompiledGraph, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
