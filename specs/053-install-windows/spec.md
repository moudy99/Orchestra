# 053 · Install Orchestra once per user

**Feature branch** `053-install-windows` · W14a · A01, A02, A24 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a Windows user, I want to install a separately signed Orchestra package and see one action in the original T3 application.

## User scenarios and testing

### US1 · Install Orchestra once per user (P1)

**Why first** — One action appears, the original chat works and my sessions and updater stay intact. This is the minimum useful outcome.

**Independent test** — Given a supported clean Windows profile has existing chat history, when I run the installer twice and restart T3, verify that one action appears, the original chat works and my sessions and updater stay intact.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given signature validation fails or the connected host pairing is unsupported, when I attempt installation, verify that no registration or T3 file changes occur and a compatibility report explains the stop.

### US3 · Interrupted registration (P2)

**Independent test** — Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

## Functional requirements

- **FR-001** · The Windows user must be able to install a separately signed Orchestra package and see one action in the original T3 application.
- **FR-002** · When I run the installer twice and restart T3, the observable result must be that one action appears, the original chat works and my sessions and updater stay intact.
- **FR-003** · Handle the case where signature validation fails or the connected host pairing is unsupported. When I attempt installation, ensure that no registration or T3 file changes occur and a compatibility report explains the stop.
- **FR-004** · Make the disposition inspectable by the authorized Windows user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A repeated installer run must reconcile a previously registered action before attempting a second registration.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent interrupted registration check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No real installation, signing or distribution without separate authorization. Fixture manifests cannot establish compatibility.

**Key record** — PackageManifest, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
