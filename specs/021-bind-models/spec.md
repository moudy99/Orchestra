# 021 · Budget work and bind roles to models

**Feature branch** `021-bind-models` · W05c, W06a, W06b · A03, A12, A13, A14, A17 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner and workflow author, I want remaining work allowances that hold across pauses, simultaneous tests, retries and restarts, each role's effective instructions, tools and model inspectable before any data is sent, and only the affected assignment continued on an authorized alternate when its model reaches capacity.

## User scenarios and testing

### US1 · Account for visits and active time (P1)

**Why first** — The visit counts once and overlapping active time is counted once for the run. This is the minimum useful outcome.

**Independent test** — Given three testers overlap during one test visit, when the run pauses for a human and later resumes, verify that the visit counts once and overlapping active time is counted once for the run.

### US2 · Stop at an exhausted allowance (P1)

**Independent test** — Given the next action would start visit 101 or time is exhausted, when a dispatch or fallback is requested, verify that no further work starts and the exhausted allowance is displayed.

### US3 · A precise boundary (P2)

**Independent test** — Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.

### US4 · Resolve role permissions and prompts (P1)

**Why** — Each assignment displays its own effective model, prompt source and allowed tools before any data is sent.

**Independent test** — Given Staff has different assignments for scoring and validation, when the owner selects separate models and ordered skills, verify that each assignment displays its own effective model, prompt source and allowed tools.

### US5 · Refuse an unmet role capability (P1)

**Independent test** — Given the host cannot deliver the system prompt or a skill requests a forbidden tool, when the role is checked, verify that the unmet capability is visible and no project context is sent.

### US6 · Step isolation (P2)

**Independent test** — Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

### US7 · Switch models on proven capacity loss (P1)

**Why last** — A fallback needs the remaining allowance from US1–US3 and the approved bindings from US4–US6.

**Independent test** — Given the primary is out of quota and the first alternate resolves to the same binding, when a second distinct authorized model is available, verify that one new attempt receives the same approved input digests and the change is attributed.

### US8 · Refuse an unsafe fallback (P1)

**Independent test** — Given the primary was denied a tool or its write is uncertain, when a fallback is considered, verify that no alternate receives data and the run shows the precise recovery action.

### US9 · Exhausted alternatives (P2)

**Independent test** — Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

## Functional requirements

- **FR-001** · The run owner must be able to see remaining work allowances across pauses, simultaneous tests, retries and restarts.
- **FR-002** · When the run pauses for a human and later resumes, the visit must count once and overlapping active time must be counted once for the run.
- **FR-003** · When the next action would start visit 101 or time is exhausted and a dispatch or fallback is requested, no further work may start and the exhausted allowance must be displayed.
- **FR-004** · At a starter step or run limit, a new attempt must stop even if a provider was just changed.
- **FR-005** · The workflow author must be able to inspect a role's instructions, skills, effective tools and model destination before sending any data.
- **FR-006** · When the owner selects separate models and ordered skills, each assignment must display its own effective model, prompt source and allowed tools.
- **FR-007** · When the host cannot deliver the system prompt or a skill requests a forbidden tool and the role is checked, the unmet capability must be visible and no project context may be sent.
- **FR-008** · Changing the validation assignment must not change the scoring assignment or grant either of them additional tools.
- **FR-009** · The run owner must be able to continue only the affected assignment on an authorized alternate when its model reaches capacity.
- **FR-010** · When a second distinct authorized model is available, one new attempt must receive the same approved input digests and the change must be attributed.
- **FR-011** · When the primary was denied a tool or its write is uncertain and a fallback is considered, no alternate may receive data and the run must show the precise recovery action.
- **FR-012** · Stop with a visible capacity reason when all permitted alternatives are used. A change of provider must never erase attempt history.
- **FR-013** · Make each budget, binding and fallback disposition inspectable by the authorized run owner or workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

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

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No billing estimates, platform timeout changes or forced termination of an unverified writer. No credential storage or live provider invocation. No silent provider substitution, expanded access or retry after an unknown charge.

**Key records** — Budget, Binding and Fallback, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
