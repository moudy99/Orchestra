# 021 · Budget work and bind roles to models

**Feature branch** `021-bind-models` · W05c, W06a, W06b · A03, A12, A13, A14, A17 · 2026-12-14 · Offline implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner and workflow author, I want remaining work allowances that hold across pauses, simultaneous tests, retries and restarts, each role's effective instructions, tools and model inspectable before any data is sent, and only the affected assignment continued on an authorized alternate when its model reaches capacity.

## User scenarios and testing

[Behavior table](contracts/behavior.md) and [task mapping](analysis.md) give the fixtures and expected observations.

| Priority | Primary story | Refusal | Boundary |
| --- | --- | --- | --- |
| P1 with P2 boundaries | US1 Count overlapping testers once | US2 Stop at exhaustion | US3 Check exact time limits |
| P1 with P2 boundaries | US4 Inspect Staff assignments | US5 Block missing capabilities | US6 Isolate overrides |
| P1 with P2 boundaries | US7 Continue on capacity loss | US8 Stop unsafe retry | US9 Exhaust distinct alternatives |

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

SC-001 through SC-009 correspond to US1 through US9 in order. Run US1, US4 and US7 once. Test all refusals and boundaries twice from independent starts. For SC-010, reopen evidence and compare subjects and dispositions without a second send or disclosure of unrelated project content.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No billing estimates, platform timeout changes or forced termination of an unverified writer. No credential storage or live provider invocation. No silent provider substitution, expanded access or retry after an unknown charge.

**Key records** — Budget, Binding and Fallback, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
