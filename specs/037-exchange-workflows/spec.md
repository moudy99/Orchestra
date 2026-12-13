# 037 · Import and export a portable team

**Feature branch** `037-exchange-workflows` · W11a · A17, A18, A19 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to move a workflow definition between projects without transferring credentials or private execution history.

## User scenarios and testing

### US1 · Import and export a portable team (P1)

**Why first** — The draft retains the graph and asset digests while local provider access needs rebinding. This is the minimum useful outcome.

**Independent test** — Given a published team includes custom roles, ordered skills and two fallback models, when I export and import it into a different project, verify that the draft retains the graph and asset digests while local provider access needs rebinding.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a package has an unknown version, redirected asset or hidden grant, when I open the import preview, verify that the invalid field is identified and no existing workflow changes.

### US3 · Portability without authority (P2)

**Independent test** — Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

## Functional requirements

- **FR-001** · The workflow author must be able to move a workflow definition between projects without transferring credentials or private execution history.
- **FR-002** · When I export and import it into a different project, the observable result must be that the draft retains the graph and asset digests while local provider access needs rebinding.
- **FR-003** · Handle the case where a package has an unknown version, redirected asset or hidden grant. When I open the import preview, ensure that the invalid field is identified and no existing workflow changes.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Importing an identical package twice must not silently replace an existing workflow or reuse its tool grants.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent portability without authority check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No automatic installation of tools, skills from remote URLs or automatic publication.

**Key record** — PortableTeam, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
