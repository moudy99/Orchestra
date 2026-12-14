# Progress · 022-own-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify, plan and tasks | Mapped W04b to A03, A04, A07, A08, A14, A16, A17, A21. Clarified independent verdicts, recovery without notification and transport fragmentation in US3, US6 and US9. |
| 2026-12-14 | T001–T010 owner | Baseline 231 tests. US2 twice and US3 name each missing capability. A partial proof or blank build stays inconclusive. Simulated. |
| 2026-12-14 | T011–T018 journal | The maintainer chose to build the local SQLite candidate before 001. US1/US4 restart restores the receipt, cursor, counters and one intent. Another owner cannot commit or resume. US5 twice keeps the bytes. US6 migrates twice, finds pending work without notification and reconciles a missing event. Offline. |
| 2026-12-14 | T020, T025 frames | Split, combined, invalid UTF-8, truncated and oversized frames. |
| 2026-12-14 | T027–T028 | Spec Kit prerequisites, lint, architecture checks, 241 tests, build and both demos passed. |
| 2026-12-14 | PR 30 review | REV-001: commit refuses a receipt whose version or sequence differs from the new state. REV-002: `end()` reports an already refused stream. Both regressions failed before the fix. 242 tests passed. |
| 2026-12-14 | PR 31 review | REV-001: a refused decoder repeats its original reason on later `push()` and `end()` calls. 242 tests passed. |

**Status** — Offline only. Both owners are inconclusive, so live writable execution stays disabled ([decision table](../../docs/ARCHITECTURE.md#execution-owner)). Open: T019, T021–T024 and the bridge half of T026 need 001 to prove a supported T3 bridge. Artifact links stay in the 014 artifact store, outside the journal. If 001 selects the T3 owner, record US7–US9 as inapplicable. Otherwise finish them before wiring 023-connect-and-plan.

**Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. Keep this log append-only with date, task, files, test result, evidence type, blocker and next action.
