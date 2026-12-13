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

- REV-001 fixed. The reader opens each file first, checks the path chain for links while the handle is open, and requires the open file's device and inode to equal the current path's. A swap between the check and the read is therefore caught. The race cannot be reproduced deterministically offline, so this is source inspection plus the existing junction test.
- REV-002 fixed. Unexpected read errors become a recorded `read-failed` denial naming the artifact, without the error text.
- REV-003 fixed. The store throws a typed `UnsafeLocation`, and only that maps to `outside`. Other errors propagate to `read-failed`.
- REV-004 fixed. A manifest listing one artifact twice is refused as not-granted.

**Second review** — REV-001 fixed. Reads load the role's needed kinds from trusted state and recheck them. A manifest that adds an artifact outside those kinds is not-granted, and one that drops a required kind is missing-parent, so neither returns any bytes (test added).

**Third review** — REV-001 fixed. Reads load the approved scope digest, scored issues and team threshold from trusted state, recompute the required and advisory split, and refuse a forged manifest as scope-changed (test added). REV-002 fixed. A handoff from another project is recorded with no grant, assignment or artifact identifiers (test added).

**Fourth review** — REV-001 fixed. Every denial records the grant and assignment from the trusted grant, if found, an empty artifact list, and a broken ID only when it is a granted artifact or a needed kind. Strings from an unvalidated manifest are never recorded (test added). REV-002 fixed. The implementation table now gives the current count of 110 tests, 13 of them handoff tests.
