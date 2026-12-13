# Progress · 012-start-run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W04a to A07, A18 in spec.md. Checked story boundaries in checklists/requirements.md. No real database selection, provider calls or composer controls. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified a deliberate second run in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 007-approve-scope, 010-store-artifacts. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Rebased onto main after PRs 9 and 10. Baseline demo completed both loops. 007 approval and 010 verified artifacts are on main. Fixtures follow contracts/behavior.md. |
| T003–T005 | `src/adapters/contracts/start.ts` rejects unknown fields, non-positive or non-finite revisions and malformed input digests. It hashes the versioned command with the canonical serializer, now shared from `src/adapters/contracts/canonical.ts` with the 009 delivery decoder. `src/application/start.ts` checks the request receipt first, then resolves the published revision, current head and verified input references. In one transaction it commits the receipt, a run with a deep-frozen snapshot copy of the revision, the first started event and one interview intent. |
| T006–T008 | `tests/support/run-store.ts` is a transactional fake with compare-and-set retry and rollback. Two concurrent starts with one key produce one run. Reusing the key with different inputs returns key-conflict with a message to use a new key, and leaves every record unchanged on two runs. A storage failure rolls back all four records, and the retry starts once. Reopened start records show request, run, revision, head and snapshot digest only, scoped to project and actor. |
| T009–T010 | After revision 4 is published, the original retry still returns revision 3, and a new key starts a distinct run on revision 4. There are exactly two interview intents, on a fresh fixture and a repeat. Mutating the stored template after commit leaves the frozen snapshot unchanged. |
| T011–T012 | Spec Kit prerequisites, 106 tests including 9 start tests, build and both demos passed. A mutation that skipped the digest comparison failed the conflict test. |

**Evidence type** — Offline tests with a transactional fake. The real run store, consent, budgets and skill bindings are covered only through the revision digest and snapshot. A07 covers duplicate submission, lost reply, a changed request and a deliberate second run. A18 covers immutable historical runs only. Next after merge is 013-journal-transitions.

## PR 12 review

- REV-001 fixed. The fake re-freezes every stored run after each commit, so a snapshot read back after later transactions is still immutable (test extended).
- REV-002 fixed. The run ID is generated once before the transaction, so retries do not use up IDs. The fake allows at most five attempts and then raises a contention error (test added). Revision, head and verification are reads, and rereading them on retry is intended.
- REV-003 fixed. A receipt whose run record is missing returns `missing-run`, separate from key-conflict (test added).

**Second review** — REV-001 fixed. The fake commits and adds one to its version only when the transaction wrote, so reads and replays never invalidate a writer and a refresh writes nothing (asserted). Copied runs are frozen when cloned. REV-002 fixed. `readStart` returns found, not-found or missing-run. REV-003 fixed. US2 now asserts the whole state, version included, is unchanged, and refusals leave the version at 0.

**Third review** — REV-001 fixed. The data model and contract now describe the implemented boundary. The command carries request, thread, workflow, revision, expected head and verified input references. Project and actor come from the trusted context, and the snapshot digest from the published revision. Grants belong to later dispatch specs. REV-002 fixed. The whole run, including input references, is deep-frozen before commit (asserted). REV-003 declined (LOW). Routing nested calls onto one draft would also merge genuinely concurrent transactions and hide the race that US1 tests. Production code never nests start transactions.
