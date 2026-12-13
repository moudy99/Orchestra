# Progress · 010-store-artifacts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W03a to A06, A16 in spec.md. Checked story boundaries in checklists/requirements.md. Reading arbitrary user paths, remote storage and report sharing are excluded. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified orphan recovery in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 008-decode-reports. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Rebased onto main after PR 9 and kept the 007–009 register and handoff entries. Baseline demo completed both loops. Fixtures follow contracts/behavior.md and use a disposable temporary root. |
| T003–T005 | `src/adapters/artifacts/markdown.ts` renders a decoded report as a fixed `<kind>.md` with identifiers and payload together in a fence longer than any backtick run. Structured JSON and Markdown are hashed separately with LF endings. `src/adapters/artifacts/store.ts` refuses a root inside Git and unsafe IDs. It writes each file exclusively into a staging folder, flushes and closes it, renames the folder into place only if the destination is absent, and verifies both digests when opening. |
| T006–T008 | `src/application/save-artifact.ts` reserves an intent with a generated ID before staging, links only after verified bytes match, and resumes by intent identity. A stop after publishing leaves the artifact unopenable until `recoverArtifacts` links it once. A disk failure before opening or during saving is raised as an exception, and a retry links exactly once. Reopened records keep the subject and digests without content and are project scoped. |
| T009–T010 | A partial staging folder is never counted, and a retry publishes the reserved artifact. Different bytes at the reserved location are reported as a conflict, kept byte-for-byte and never linked. A changed draft for the same visit is refused. A corrupted or removed file fails integrity. Each US3 case runs on a fresh fixture and a repeat. |
| T011–T012 | `tests/architecture.test.ts` now allows only `node:crypto`, `node:fs`, `node:fs/promises` and `node:path` in adapters. `.gitignore` keeps ignoring runtime `artifacts/` folders but includes `src/adapters/artifacts/`. Spec Kit prerequisites, 87 tests including 10 artifact tests, build and both demos passed. A mutation that skipped digest verification failed two tests. |

**Evidence type** — Offline tests on a temporary local folder. The ledger is an in-memory test double. Its durable owner is chosen by the execution-owner specs. A06 covers interrupted saving only, and A16 covers corruption, removal, conflicts and path escape. Full disk is exercised as an injected write failure. Next after merge is 011-scope-handoffs.

## PR 10 review

- REV-001 fixed. Identifiers moved from code spans into the fenced JSON block, so the Markdown stays inert even for a value with backticks. A test covers this.
- REV-003 fixed. Bytes that fail verification right after this save wrote them are reported as integrity. Bytes that were already there and differ are reported as conflict.
- REV-002 deferred (LOW). The only producer of a draft is `renderArtifact`, which computes both digests from the same bytes. A mismatched draft fails verification and is never linked.
- REV-004 deferred (LOW). A leftover staging folder never counts as evidence. Since the second review, saves no longer remove leftovers, because that could destroy a concurrent write. Removing abandoned ones can join a later retention task.

**Second review** — REV-001 fixed. Each save stages in a uniquely named folder, verifies the staged bytes and publishes each file with a hard link, which fails instead of replacing an existing file. Two parallel saves publish once and leave no staging behind. Leftover staging from a crash is never read or deleted by another save. REV-002 fixed. A draft whose digests disagree with its bytes is refused before anything is published, so the reserved location stays clean. REV-003 fixed. When every present file matches but one is absent, the artifact opens as missing, so a partial publish of its own bytes resumes on retry. Different bytes are still a conflict.

**Third review** — REV-001 fixed. The store's save returns saved, conflict or integrity. When a destination file already exists it is compared with the expected digest, and the use case links only after the store reports saved. REV-002 fixed. A file sitting where the artifact folder belongs is reported as a conflict and left untouched. REV-003 fixed. `markdown.ts` imports `Buffer` from `node:buffer`, which the architecture test now allows in adapters.

**Fourth review** — REV-001 fixed. Re-saving a linked artifact now verifies its bytes. A removed file is republished from the matching draft and reported as existing. Corrupted bytes are refused as a conflict and kept. REV-002 kept (LOW). A mismatch at a linked location contradicts verified evidence, so opening reports integrity. REV-003 fixed. The REV-004 note above now says leftover staging folders are kept.

**Fifth review** — REV-001 fixed. The link is checked again after the awaited store calls, so two concurrent saves of one draft link it once and the second reports existing (use-case test added). REV-002 fixed. A file blocking an ancestor folder makes staging fail with a conflict, the file is left untouched and nothing is created (test added).

**Sixth review** — REV-001 fixed. Opening also treats a file blocking the destination or an ancestor as a conflict, so the use case returns conflict instead of throwing (use-case test added). On Windows a blocked ancestor reads as ENOENT, so recovery reports it as missing there and as conflict on POSIX. It is never linked either way. REV-002 kept (LOW). FR-005 requires conflicting bytes to stay for inspection, so a conflicted intent stays pending and recovery reports it each time. Clearing one is a deliberate manual step, and a supported retire action can come with the run-history specs.
