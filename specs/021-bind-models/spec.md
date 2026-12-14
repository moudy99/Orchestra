# 021 · Budget work and bind roles to models

**Feature branch** `021-bind-models` · W05c, W06a, W06b · A03, A12, A13, A14, A17 · 2026-12-14 · Offline implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

## User scenarios

Run owners control active time and retries. Workflow authors inspect role permissions before sharing data. The [scenario table](contracts/behavior.md) defines US1–US9. US3, US6 and US9 are P2 boundary cases. The others are P1. See [test coverage](analysis.md).

## Functional requirements

- **FR-001** Show remaining work across parallel tests, retries, pauses and restarts.
- **FR-002** Count a resumed visit once. Union active time, excluding human waits.
- **FR-003** Block visit 101 or exhausted time before work starts. Name the limit.
- **FR-004** Enforce step and run limits even after provider changes.
- **FR-005** Let authors inspect instructions, skills, tools and model before sending.
- **FR-006** Show each assignment’s model, prompt source, ordered skills and effective grants.
- **FR-007** Report missing system channels or forbidden tools without sending project data.
- **FR-008** Validation overrides cannot change scoring or expand either tool set.
- **FR-009** On proven capacity loss, retry only the affected assignment.
- **FR-010** Attribute one fresh attempt on a different authorized pair with identical approved input digests.
- **FR-011** Explain recovery for tool denial or uncertain writes. Send nothing to alternates.
- **FR-012** Stop visibly on exhaustion and retain attempt history across providers.
- **FR-013** Authorized owners can reopen budget, binding and fallback decisions with original subjects and outcomes. Exclude unrelated project data.

## Edge cases and success criteria

Each check is made independently of the initiating action.

SC-001 through SC-009 correspond to US1 through US9 in order. Run US1, US4 and US7 once. Test all refusals and boundaries twice from independent starts. For SC-010, reopen evidence and compare subjects and dispositions without a second send or disclosure of unrelated project content.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No billing estimates, platform timeout changes or forced termination of an unverified writer. No credential storage or live provider invocation. No silent provider substitution, expanded access or retry after an unknown charge.

**Key records** — Budget, Binding and Fallback, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
