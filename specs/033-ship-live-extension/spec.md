# 033 · Ship the live Full Team extension for Windows

**Feature branch** `033-ship-live-extension` · 2026-12-14 · Implemented, pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user on Windows, I want to install Orchestra with one file, press an Orchestra button, agree the scope and have the Full Team do the work in T3 Code, so that I get a reviewed and tested commit without coordinating the agents myself.

This spec implements the integration decision for [001](../001-t3-integration/research.md): T3 Labs Workflows own execution, and the button comes from a locally built custom frontend because the stock composer has no extension point. The 001 research page records that decision in the PR that follows this one. Until then the findings are in [the evidence](progress.md) and the decisions in [the design](plan.md).

## User scenarios and testing

### US1 · Run the Full Team on a real project (P1)

**Independent test** — Start a run for a small change on a throwaway repository. Approve the scope. Verify that a planner, implementer, reviewer, three testers and a reporter run in their own threads and that the result is one commit on a run branch.

### US2 · Stay in control of the scope (P1)

**Independent test** — Start a run and choose revise with a reason, then stop. Verify that the analyst revises the text, that the next question shows a new revision and that no project file changed before approval.

### US3 · Trust what the team reports (P1)

**Independent test** — Have an implementer report a commit that does not exist, a reviewer report an old commit and a tester report incomplete coverage. Verify that none of them advances the run.

### US4 · Install and remove with one file (P1)

**Independent test** — Run the installer on a machine with T3 Code, then run it with `--uninstall`. Verify that only Orchestra's folder and one workflow file were written and removed, and that T3 settings and other workflow files are unchanged.

### US5 · Start from an Orchestra button (P2)

**Independent test** — Build the interface with the installer, trust it in T3 Code and press Orchestra in the composer. Verify that the message is prepared for the analyst and that View → Restore Bundled Frontend returns the original interface.

## Functional requirements

- **FR-001** · A run starts from a request file named by a ticket. The start command carries only the ticket, so that no shell can damage the request text.
- **FR-002** · No agent plans or changes anything before the user approves the exact requirements revision shown in the scope question. Revise sends the reason to the analyst and asks again. Stop and a timeout end the run. The question shows the full requirements text and is named after the revision. While the analyst lists open questions, approve is not offered and the user answers them through revise. An approval, a ruling on bug evidence and a retry count only when the user gives them in the T3 Code app: the same answer sent by a tool or an agent is refused.
- **FR-003** · The run follows the Full Team route and limits from `templates/full-team.json`, decided by the existing domain rules: plan, implement, review, score, test, validate and report, with corrections back to planning.
- **FR-004** · The implementer works on one run branch and never pushes. The workflow names the branch and accepts a reported commit only when Git shows it as the tip of that branch, the branch contains the starting commit and the tip differs from it. Before the report it checks that the branch still ends at the tested commit.
- **FR-005** · A review, score, test or report for another commit, an incomplete score or decision list and a tester that did not complete its coverage do not advance the run. The step is retried once with the reason. After that the user chooses retry or stop. A result that was not accepted is dropped and reaches neither a later brief nor the report.
- **FR-006** · A reached correction limit or the template's limit on the agents' working time ends the run with the open or undecided issues and the branch named. No step starts after the time limit, a step that started before it may finish, and time spent waiting for the user does not count.
- **FR-007** · Each role uses the model bound to its slot, or the project default. A second model is tried only for quota and rate-limit failures and only for roles that do not write. A failed implementer pauses the run and continues in its own thread on retry. T3 Code itself restarts an agent turn once when the provider process dies, which Orchestra cannot turn off, so every implementer result is still checked with Git. T3 Code reports a failure only as text, so the second model is tried when that text names a quota or rate limit. A requested runtime mode applies to the implementer and the testers only. T3 Code 0.1.16 has no read-only mode, so the read-only roles run in the project's default mode and are held to their role by their brief.
- **FR-008** · With a base branch in the request, the implementer and testers work in separate worktrees and the user's folder is not switched.
- **FR-009** · The installer verifies every file against its manifest, supports only listed T3 Code versions, writes only under the per-user Orchestra folder and one workflow file, compares both the T3 Code launcher's version and the running server's version, refuses a folder that a link redirects elsewhere, holds one lock for install, uninstall, the interface build and their cleanup, which Windows releases when the process ends, and never edits T3 settings or switches the frontend. It owns the workflow file only while the file is exactly what it wrote.
- **FR-010** · Uninstall removes only files it can prove it wrote and the `build` and `interface` folders it generated, which are Orchestra's as a whole. It keeps request files unless the user asks to remove them, leaves a changed workflow file in place and says so, and refuses while a run is active unless told to stop it, or when T3 Code cannot list every run.
- **FR-011** · The Orchestra button is added by building T3 Code's public source on the user's machine. The installer does this by default, so that one installation is enough, and continues without the button when Git or Node.js is missing. An earlier build is reused only when it was made for the same T3 Code version and entry file. No built copy of the T3 interface is published, and only the user can trust the built interface in T3 Code.
- **FR-012** · Every brief marks project and agent text as data, and the entry instructions forbid answering workflow questions for the user.

## Out of scope

The team designer, run history views, exports, upgrade in place, code signing, other hosts and any T3 version not listed in the release notes. Run progress is shown by T3 Code's own workflow view.

## Success criteria

- **SC-001** · Offline tests cover every requirement above against a fake host and temporary folders.
- **SC-002** · One real run on T3 Code 0.1.16 reaches a verified commit, review and all three testers, recorded in [the evidence](progress.md) with the number of real runs used.
- **SC-003** · The installer installs, reports status and uninstalls on a real T3 Code 0.1.16 machine without changing T3 settings or other workflow files.
