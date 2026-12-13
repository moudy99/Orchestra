# Progress · 008-decode-reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W02b to A05, A09, A10 in spec.md. Checked story boundaries in checklists/requirements.md. Source authentication, final routing and file writes are excluded. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified every report variant in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — Independent against the existing v1 baseline. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## 2026-12-13 · Offline implementation

| Tasks | Evidence |
| --- | --- |
| T001–T003 | Rebased after PR 7 and retained both documentation entries. The original demo completed both loops. The new decoder tests initially failed because the adapter was missing. |
| T004–T005 | Added strict v1 report schemas in src/adapters/contracts/reports.ts and plain types and duplicate detection in src/domain/evidence.ts. |
| T006–T008 | Added safe field paths in src/adapters/contracts/report-errors.ts. Replayed valid and malformed reports and verified failures never include private inputs or partial results. |
| T009–T010 | tests/decode-reports.test.ts exercises all eight kinds with missing fields, unknown properties and unsupported versions. Tested explicit empty review, duplicate IDs, numeric boundaries and invalid dispositions. |
| T011–T012 | Spec Kit prerequisites, 61 tests including 12 report tests, build and both demos passed. Updated the register, handoff and contract. One new spec in the PR. |

A05, A09 and A10 have decoder evidence only. Source identity, expected coverage and tester joins require later features. Next after merge is 009-correlate-results.

## PR 8 review

- REV-001. The installed Zod strict object reported the enclosing object for an unknown key. The formatter now independently follows declared fields and array indices. A synthetic issue path verifies truncation even if the validator supplies an unexpected name.
- REV-002. Added malformed digest cases, empty required criteria, 8192 and 8193 UTF-16 units, and 512 and 513 collection entries. These checks use offline fixtures.
