# Progress · 011-scope-handoffs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W03b to A06, A16, A17 in spec.md. Checked story boundaries in checklists/requirements.md. No ambient repository access, provider dispatch or permission expansion. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified revoked access in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 009-correlate-results, 010-store-artifacts. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Built on 010-store-artifacts, because 010 is a predecessor. Rebase onto main after PR 10 merges. Fixtures save requirements, review and test reports through the 010 store in a disposable temporary root. |
| T003–T005 | `src/domain/handoff.ts` plans a handoff as the grant's artifact IDs filtered by the role's needed kinds, in grant order. It refuses a revoked or cross-project grant, a denied destination, duplicate grant IDs, unknown parents and missing required kinds. Issues scored above the team's `reviewFixAbove` (5) are required, so R1 at 8 is required and R2 at 5 is advisory. The approved scope digest is carried through. `src/adapters/artifacts/read.ts` refuses a location outside the root, checks every path component and both files with `lstat` to refuse junctions and symlinks, then verifies both digests through the 010 store. |
| T006–T008 | `src/application/read-handoff.ts` reloads the grant at read time, rechecks the manifest and returns every input or none. A changed parent digest or an escaping location returns zero bytes and names the broken artifact. Report text is returned as quoted evidence only. Records hold project, grant, assignment, artifact IDs, outcome and broken ID, never content. An unrelated test report is never disclosed. |
| T009–T010 | Asking for a different destination than the manifest names requires a new plan. A destination removed from the grant, or a revoked grant, denies a valid manifest. A directory junction is refused as redirected. Each runs on a fresh fixture and a repeat. |
| T011–T012 | Spec Kit prerequisites, 104 tests including 7 handoff tests, build and both demos passed at the first push. After the PR 11 reviews the suite has 110 tests, 13 of them handoff tests. A mutation that ignored symbolic links failed the junction test. |

**Evidence type** — Offline tests on a temporary folder. Grants and the ledger are in-memory doubles. A06 covers the required and advisory split, A16 covers substitution, removal and escape, and A17 covers a revoked destination, injected text kept as quoted evidence and a credential kept out of records. Provider dispatch remains out of scope. Next after merge is 012-start-run.

## PR 11 review

| Round | Resolution |
| --- | --- |
| 1 | The reader checks links while the file is open and compares device and inode. Unexpected read errors are recorded as `read-failed`. Only a typed `UnsafeLocation` maps to `outside`. Duplicate artifacts are refused. |
| 2 | Reads recheck the role's needed kinds from trusted state. Tested. |
| 3 | Reads recompute the approved scope split and refuse a forged one. Another project's handoff records no identifiers. Tested. |
| 4 | Denials record only trusted identifiers. Tested. |
| 5 | Each ledger record is checked against the manifest inside the read loop, and splits are compared exactly. Tested. The LOW inode-test finding is deferred because it needs an injected seam. |
