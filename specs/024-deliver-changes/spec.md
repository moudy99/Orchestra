# 024 · Isolate, verify and review a change

**Feature branch** `024-deliver-changes` · W08a–W09a · A08, A09, A12, A13, A14, A15 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want the team to write in an isolated workspace that leaves my files untouched, deliver one attributable local commit that survives a lost acknowledgement, and review every new commit against the agreed baseline with each accepted issue rechecked.

## User scenarios and testing

### US1 · Prepare an isolated writable workspace (P1)

**Why first** — One owned workspace opens at H0 and the original file remains byte-identical. This is the minimum useful outcome.

**Independent test** — Given the original project contains an unrelated dirty file, when an approved plan requests an isolated workspace at H0, verify FR-002.

### US2 · Refuse a competing workspace claim (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a second run requests the same writable location or the parent moves, when the writer attempts to claim access, verify FR-003.

### US3 · Workspace identity (P2)

**Independent test** — Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

### US4 · Verify one local implementation commit (P1)

**Independent test** — Given the leased Implementer supplies the authorized patch at H0, when the commit succeeds but its acknowledgement is lost, verify FR-006.

### US5 · Refuse an unverified commit (P1)

**Why required** — The commit must be safe under a conflicting or incomplete input.

**Independent test** — Given a hook fails, an extra path is staged or another writer changes HEAD, when the operation reaches its final check, verify FR-007.

### US6 · Changed tree proof (P2)

**Independent test** — Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

### US7 · Review and repair a changed revision (P1)

**Independent test** — Given H1 has R1 scored 8 and R2 scored 5, when the team fixes R1 in H2, verify FR-010.

### US8 · Hold testing without a recheck (P1)

**Why required** — Testing must be safe under a conflicting or incomplete review.

**Independent test** — Given the H2 reviewer omits the R1 recheck or replays H1 clearance, when the team requests testing, verify FR-011.

### US9 · Earlier fix regression (P2)

**Independent test** — Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

## Functional requirements

- **FR-001** · The developer must be able to inspect the intended base and write scope while their existing files stay untouched.
- **FR-002** · When an approved plan requests an isolated workspace at H0, one owned workspace must open at H0 and the original file must remain byte-identical.
- **FR-003** · When a second run requests the same writable location or the parent moves and the writer attempts to claim access, the competing write must be refused and existing work preserved.
- **FR-004** · Two paths leading to the same writable workspace must not grant two independent write leases.
- **FR-005** · The developer must be able to review an attributable change with check evidence and recover it after a lost acknowledgement.
- **FR-006** · When the commit succeeds but its acknowledgement is lost, recovery must adopt the same H1 exactly once with H0 as parent and the verified proposed tree.
- **FR-007** · When a hook fails, an extra path is staged or another writer changes HEAD and the operation reaches its final check, no unverified revision may be accepted and all pending user changes must remain available.
- **FR-008** · A commit with the expected parent but a different tree cannot count as the requested implementation.
- **FR-009** · The developer must be able to see every new commit reviewed against the agreed baseline and each previously accepted issue checked again.
- **FR-010** · When the team fixes R1 in H2, one correction plan must target R1, R2 must remain advisory and a fresh H2 review must recheck R1 before testing.
- **FR-011** · When the H2 reviewer omits the R1 recheck or replays H1 clearance and the team requests testing, no test group may start and the missing recheck must be named.
- **FR-012** · A new finding that reopens an earlier defect must retain its prior attempts and evidence rather than silently clearing that defect.
- **FR-013** · Make each workspace, commit and review disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent workspace identity check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent changed tree proof check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent earlier fix regression check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Use a generated repository for tests. No push, reset, automatic stash, removal of user work, remote publication or deletion of failed work. Host commits and local commits must be mutually exclusive. No GitHub actions, automatic merges or bypass of the review gate.

**Key records** — Workspace, WriteIntent and ReviewRound, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
