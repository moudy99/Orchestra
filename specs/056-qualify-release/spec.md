# 056 · Qualify the first Windows pilot

**Feature branch** `056-qualify-release` · W15a · A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a release maintainer, I want to make a supported-build decision from reproducible evidence before offering Orchestra to another developer.

## User scenarios and testing

### US1 · Qualify the first Windows pilot (P1)

**Why first** — The build pair has attributable evidence for every required outcome and a documented rollback. This is the minimum useful outcome.

**Independent test** — Given an authorized disposable project and signed candidate are available, when the pilot completes both correction paths, reconnects and removes Orchestra, verify that the build pair has attributable evidence for every required outcome and a documented rollback.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a required case lacks evidence or a destructive regression appears, when the release decision is requested, verify that the pairing stays unqualified and identifies the failing case and recovery owner.

### US3 · Version-specific verdicts (P2)

**Independent test** — Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.

## Functional requirements

- **FR-001** · The release maintainer must be able to make a supported-build decision from reproducible evidence before offering Orchestra to another developer.
- **FR-002** · When the pilot completes both correction paths, reconnects and removes Orchestra, the observable result must be that the build pair has attributable evidence for every required outcome and a documented rollback.
- **FR-003** · Handle the case where a required case lacks evidence or a destructive regression appears. When the release decision is requested, ensure that the pairing stays unqualified and identifies the failing case and recovery owner.
- **FR-004** · Make the disposition inspectable by the authorized release maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Changing either host build or the signed candidate invalidates the prior compatibility decision for that combination.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent version-specific verdicts check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. This feature prepares a decision. It does not publish binaries, create a release or authorize paid activity.

**Key record** — Qualification, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
