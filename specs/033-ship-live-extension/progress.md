# Progress · 033-ship-live-extension

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Each row says how the result was obtained: an offline test, source inspection or an observation on the owner's T3 Code 0.1.16 with the throwaway repository.

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-14 | T001, T002 | Observed on the host: a workflow file importing a module from outside the workflows folder loaded and completed with a typed result. No agent ran. Findings in [001 research](../001-t3-integration/research.md). |
| 2026-12-14 | T003–T005 | Offline: workflow adapter and fake-host tests. |
| 2026-12-14 | Real run 1 | Observed: scope question, plan, one commit on `orchestra/743d59067672`, review with no findings and three parallel testers in 2 minutes 24 seconds on one small model. The run stopped because the interface tester could not run interface checks on a project with no interface. Fix: checks that cannot apply count as completed, and a pause now asks retry or stop instead of ending the run. |
| 2026-12-14 | T006 | Observed: `start.cmd` with a ticket started the installed workflow and the first step loaded the request file. A second start with the same ticket returned the same run. A missing file failed the first step with the file named. A ticket with a slash was refused by the helper. |
| 2026-12-14 | Real run 2 | Observed: revise at the scope question produced a revised text and a second question with a new revision. After approval the implementer refused to work because the analyst's text said "not approved", and reported the commit "none", which the run accepted. The testers then blocked and the new retry-or-stop question appeared. Fixes: later briefs state that the user approved the revision, the analyst is told to leave status wording out, and the workflow resolves the branch tip with Git before accepting a commit. |
| 2026-12-14 | T007–T012 | Offline: tests for the scope question, Git verification, retry and stop, limits and worktree mode. |
| 2026-12-14 | T013–T016 | Offline: installer adapter tests on temporary folders. Observed: the executable installed, reported status, uninstalled and reinstalled on the host. One workflow file was written and removed. Request files were kept. T3's settings file and workflow folder were otherwise untouched. |
| 2026-12-14 | T017, T018 | Observed: the v0.1.16 interface built on this machine with the Orchestra button, and the button text is in the built bundle. Not observed: pressing it in T3 Code, which needs the owner's trust choice (T019). |
| 2026-12-14 | Real run 3 | Observed on the reinstalled build: a base branch in the request, Claude Haiku 5.5 for reasoning and testing and a Codex model for coding. The run completed in 3 minutes 36 seconds. The implementer committed `9239a8f` on `orchestra/71b55b80f03d` in its own worktree, the workflow resolved the same tip with Git, the reviewer found nothing, three testers ran in parallel in their own worktrees and the reporter wrote the report. The owner's folder stayed on its branch. The report asked for tester evidence it had not been given and read the approval id as a commit. Fix: the reporter now receives the latest review and each tester's summary, and the approval note says it is not a commit. |
| 2026-12-14 | Real runs so far | Three paid runs, 20 agent threads in total, all on small models. Four more starts used no model: a duplicate start, a stop at the scope question, a cancellation and a missing request file. |
