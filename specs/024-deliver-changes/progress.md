# Progress · 024-deliver-changes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W08a, W08b and W09a to A08, A09, A12, A13, A14, A15 in spec.md. Checked story boundaries in checklists/requirements.md. A second pass added US3, US6 and US9. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-14 | Merge | Combined the three specs into one feature. Renumbered stories, requirements, success criteria and tasks, and merged the shared disposition requirement into FR-013. Rewrote predecessors to the new register numbers. |
| 2026-12-14 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Specified. Implementation pending. Start at T001. |
| 2026-12-14 | Delivery | Too large for one review, so the maintainer chose three PRs in order: workspace (US1–US3), commit (US4–US6), then review (US7–US9). |
| 2026-12-14 | T001, T003–T007, T009–T010 workspace | Baseline 248 tests. [Git adapter](../../src/adapters/git/inspect.ts) runs argument vectors without inherited GIT_ variables. [Preparation](../../src/application/prepare-workspace.ts) claims the lease before creating a worktree outside the project. US1 opens at H0, adopts on retry and keeps user files byte-identical. US2 twice refuses another run, an unsafe location and a moved parent, keeping work. US3 twice treats a junction path as the same workspace and never removes a dirty one. Generated repositories. 251 tests passed. |
| 2026-12-14 | PR 35 reviews 1–11 | A path through a file is `occupied`, and only the Git adapter may spawn processes. Release counts ignored files as dirty, so it never deletes them, and a file at the requested path is `occupied`. Leases: an occupied path, a non-empty folder, the run's branch at another path or a failed create frees the lease; a registered worktree whose folder was deleted is recreated from the kept branch, while a moved owned workspace keeps it. Release removes the run's own worktree first and frees the lease last, keeps `orchestra/<runId>` for a later reopen, ignores the base, treats a deleted folder as clean and returns `absent` when nothing is leased. Paths: canonical through junctions and missing parents, exact comparison, inside-project checked before the base. Git failures keep their exit code and stderr as the cause. T008 added. Each fix had a check that failed against the previous code; disputed findings are answered on the PR. |

**Predecessors** — 014-claim-assignments, 016-control-run, 017-score-reviews, 020-bound-corrections, 021-bind-models, 022-own-runs, 023-connect-and-plan. Acceptance remains unverified until implementation. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.
