# Progress · 009-correlate-results

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W02b to A03, A05, A10 in spec.md. Checked story boundaries in checklists/requirements.md. No new scheduler, subscriptions or live provider requests. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified conflicting redelivery in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 008-decode-reports. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Rebased onto main after PR 8 and kept the 007 and 008 register and handoff entries. Baseline demo completed both loops. Fixtures follow contracts/behavior.md. |
| T003–T005 | `src/adapters/contracts/delivery.ts` decodes the provider envelope separately from the report and hashes the raw payload through a function supplied by `src/classify.ts`. `src/domain/correlation.ts` compares source, external reference, run, visit, assignment, attempt, active head and ordered parent digests. Outcomes are current, stale, unattributed or invalid, with duplicate and conflict for redelivery. |
| T006–T008 | `src/application/classify-result.ts` runs inside the caller's transaction, records one disposition per project, source and event, and returns a proposal only for new current evidence. Model identity is marked unverified. Stale replies for superseded A1, old head H1, changed parent digest and reordered parents produce no proposal and leave dispatches unchanged on two runs. Reopened records match the original disposition and contain no payload text. Cross-project collisions stay isolated. |
| T009–T010 | Replaying E7 from source S2 is classified separately. Changed bytes under S1/E7 return a conflict twice, with no proposal, and the original digest is unchanged. Repeated on a fresh fixture. |
| T011–T012 | Spec Kit prerequisites, 73 tests including 8 correlation tests, the architecture boundary check, build and both demos passed. A mutation that disabled the head rule failed the suite. |

**Evidence type** — Simulated offline tests only. A03, A05 and A10 have correlation evidence for attempt, head, duplicate and stale delivery. Actual model identity, tester joins and cursor advancement remain for later specs. The transaction owner must commit the disposition record and any accepted proposal together. Next after merge is 010-store-artifacts.

## PR 9 review

- REV-001 fixed. The payload digest now uses a canonical serialization with sorted keys. Reordered keys are a duplicate and a changed value is a conflict. Numbers that parse to the same value, such as 1e2 and 100, are the same reply.
- REV-002 fixed. A delivery with no matching dispatch is not recorded, so it can be attributed after the dispatch is registered. At that revision a delivery contradicting an existing dispatch was still recorded. The second review changed this so no unattributed delivery is recorded.
- REV-003 disputed. `src/classify.ts` follows the documented composition-root pattern of `src/answer.ts` and `src/simulate.ts` in docs/ARCHITECTURE.md. tests/architecture.test.ts forbids `node:` imports in adapters, so the hash stays injected from the root.
- REV-004 deferred (LOW). The invalid marker stays on Delivery until a second consumer needs a different shape.

**Fourth review** — Numbers are now encoded exactly in the payload digest. Infinity, -0 and undefined each get a distinct token, so 1e999 compared with null and -0 compared with 0 are conflicts.

**Third review** — Invalid reports are recorded only when a trusted dispatch matches the source and external reference, so untrusted input cannot create records.

**Second review** — REV-001 fixed: unattributed deliveries are never recorded, so a later or corrected dispatch can attribute them. REV-002 fixed: data-model.md and the contract inputs now match the implemented Delivery, Dispatch and disposition record. REV-003 (LOW) was later found to apply, because JSON.parse turns 1e999 into Infinity. See the fourth review. REV-004 (LOW): that test registers a dispatch on purpose, so the immutability snapshot does not apply.
