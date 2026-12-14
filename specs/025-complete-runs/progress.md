# Progress · 025-complete-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W09b and W12b to A03, A10–A12, A14–A17, A21 in spec.md. Checked story boundaries in checklists/requirements.md. A second pass added US3, US6 and US9. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-14 | Merge | Combined the three specs into one feature. Renumbered stories, requirements, success criteria and tasks, and merged the shared disposition requirement into FR-013. Rewrote predecessors to the new register numbers. |
| 2026-12-14 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Specified. Implementation pending. Start at T001. |
| 2026-12-14 | Delivery | Same split as 024: journey (US1–US3), completion (US4–US6), then views (US7–US9), one PR each. |
| 2026-12-14 | T001–T009 journey | All predecessors are merged on main (010, 011, 013, 015, 018, 019, 023, 024). Baseline 271 tests. [Test revision](../../src/application/test-revision.ts) freezes members at journey start, opens one tester group per visit only after the 024 admission, refuses a second visit on a tested head and queues one dispatch per member. [Full team](../../src/application/full-team.ts) settles a joined visit through the existing defect validation and correction ledger: valid defects become one QA correction and a clean join requests finalization once. A missing tester, a stale report or an uncertain Staff decision holds and names the evidence. [Journey support](../../tests/support/rename-journey.ts) drives H0 to H3 with one review fix and one QA fix: three commits, two charged rounds and one finalization request, also with one tester and after a restart. Removing the tested-head guard or the finalization replay fails the tests. 275 tests passed. |

**Predecessors** — 010-store-artifacts, 011-scope-handoffs, 013-journal-transitions, 015-accept-results, 018-join-testers, 019-validate-defects, 023-connect-and-plan, 024-deliver-changes. Acceptance remains unverified until implementation. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.
| 2026-12-14 | PR 39 review | Data model and residual-risk note now match the implemented journey. A commit landing between the 024 admission and the visit holds the visit as stale-head with no group or dispatch. The admission is idempotent per head and was valid when it committed. Reverting the guard fails the new test. 276 tests passed. |
| 2026-12-14 | PR 39 review 2 | A finalized journey refuses new heads, so no later visit can open (the tested-head guard holds the final head). The restart test now also crashes after the finalization commit and the retry replays with one intent. Removing either guard fails a test. 277 tests passed. |
