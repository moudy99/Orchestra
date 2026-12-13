# Specification register

**Local catalog** · [Ordered implementation queue](QUEUE.md) · [One-branch handoff](../docs/SPEC_HANDOFF.md)

[Documentation](../docs/README.md) · [How to contribute](../CONTRIBUTING.md) · [Open PRs](https://github.com/moudy99/Orchestra/pulls)

[002 · Full Team role library](002-full-team/spec.md) — editable prompts and skills.

Each feature has a named branch and dedicated PR. Its entry appears on that branch and becomes visible on main after merge. See [the full plan](../docs/FULL_PLAN.md).

| Spec | Scope | Status |
| --- | --- | --- |
| [006](006-review-gate/spec.md) | Protect main, classify findings and gate automated updates | Neon repairs disabled |
| [001](001-t3-integration/spec.md) | T3 activation, compatibility and execution ownership | Investigation |
| [003](003-pr-review/spec.md) | Build validation and advisory OpenCode review | Implemented |
| [004](004-workflow-guide/spec.md) | Full Team diagram and interactive walkthrough | Browser tested |
| [005](005-review-skills/spec.md) | Diagnose missing reviews and triage findings | Contributor skills |

## Planned implementation branches

| Draft | Work | Tasks |
| --- | --- | --- |
| [007 · Approve one requirements draft](007-approve-scope/spec.md) | W02a | [Tasks](007-approve-scope/tasks.md) |
| [008 · Validate specialist reports](008-decode-reports/spec.md) | W02b | [Tasks](008-decode-reports/tasks.md) |
| [009 · Correlate replies to the active attempt](009-correlate-results/spec.md) | W02b | [Tasks](009-correlate-results/tasks.md) |
| [010 · Save immutable handoff evidence](010-store-artifacts/spec.md) | W03a | [Tasks](010-store-artifacts/tasks.md) |
| [011 · Restrict each agent's handoff](011-scope-handoffs/spec.md) | W03b | [Tasks](011-scope-handoffs/tasks.md) |
| [012 · Freeze a run at submission](012-start-run/spec.md) | W04a | [Tasks](012-start-run/tasks.md) |
| [013 · Commit ordered state transitions](013-journal-transitions/spec.md) | W04a | [Tasks](013-journal-transitions/tasks.md) |
| [014 · Claim and dispatch one assignment](014-claim-assignments/spec.md) | W04b | [Tasks](014-claim-assignments/tasks.md) |
| [015 · Settle verified work once](015-accept-results/spec.md) | W04b | [Tasks](015-accept-results/tasks.md) |
| [016 · Pause, resume and cancel safely](016-control-run/spec.md) | W04c | [Tasks](016-control-run/tasks.md) |
| [017 · Route reviewed findings](017-score-reviews/spec.md) | W05a | [Tasks](017-score-reviews/tasks.md) |
| [018 · Join independent tester reports](018-join-testers/spec.md) | W05b | [Tasks](018-join-testers/tasks.md) |
| [019 · Adjudicate tester defects](019-validate-defects/spec.md) | W05b | [Tasks](019-validate-defects/tasks.md) |
| [020 · Bound correction rounds](020-bound-corrections/spec.md) | W05c | [Tasks](020-bound-corrections/tasks.md) |
| [021 · Account for visits and active time](021-budget-work/spec.md) | W05c | [Tasks](021-budget-work/tasks.md) |
| [022 · Resolve role permissions and prompts](022-bind-roles/spec.md) | W06a | [Tasks](022-bind-roles/tasks.md) |
| [023 · Switch models on proven capacity loss](023-fallback-models/spec.md) | W06b | [Tasks](023-fallback-models/tasks.md) |
| [024 · Verify a single durable execution owner](024-select-run-owner/spec.md) | W04b | [Tasks](024-select-run-owner/tasks.md) |
| [025 · Persist the selected run journal](025-persist-run-state/spec.md) | W04b | [Tasks](025-persist-run-state/tasks.md) |
| [026 · Connect a verified T3 assignment](026-connect-t3-agents/spec.md) | W06a | [Tasks](026-connect-t3-agents/tasks.md) |
| [027 · Clarify requirements across drafts](027-interview-user/spec.md) | W07a | [Tasks](027-interview-user/tasks.md) |
| [028 · Turn approved scope into a plan](028-write-plans/spec.md) | W07b | [Tasks](028-write-plans/tasks.md) |
| [029 · Prepare an isolated writable workspace](029-isolate-workspace/spec.md) | W08a | [Tasks](029-isolate-workspace/tasks.md) |
| [030 · Verify one local implementation commit](030-verify-commit/spec.md) | W08b | [Tasks](030-verify-commit/tasks.md) |
| [031 · Review and repair a changed revision](031-review-revisions/spec.md) | W09a | [Tasks](031-review-revisions/tasks.md) |
| [032 · Run the Full Team correction journey](032-exercise-team/spec.md) | W09b | [Tasks](032-exercise-team/tasks.md) |
| [033 · Produce a verified final report](033-finalize-run/spec.md) | W09b | [Tasks](033-finalize-run/tasks.md) |
| [034 · Version an editable team definition](034-version-workflows/spec.md) | W10a | [Tasks](034-version-workflows/tasks.md) |
| [035 · Compile safe decisions and loops](035-compile-graph/spec.md) | W10b | [Tasks](035-compile-graph/tasks.md) |
| [036 · Manage saved teams](036-manage-library/spec.md) | W11a | [Tasks](036-manage-library/tasks.md) |
| [037 · Import and export a portable team](037-exchange-workflows/spec.md) | W11a | [Tasks](037-exchange-workflows/tasks.md) |
| [038 · Edit agents and step overrides](038-edit-assignments/spec.md) | W11b | [Tasks](038-edit-assignments/tasks.md) |
| [039 · Build teams by graph or keyboard](039-edit-routes/spec.md) | W11b | [Tasks](039-edit-routes/tasks.md) |
| [040 · Recover unfinished editor work](040-recover-drafts/spec.md) | W11b | [Tasks](040-recover-drafts/tasks.md) |
| [041 · Register Orchestra beside the model picker](041-register-composer/spec.md) | W12a | [Tasks](041-register-composer/tasks.md) |
| [042 · Submit exactly one team request](042-capture-request/spec.md) | W12a | [Tasks](042-capture-request/tasks.md) |
| [043 · Rebuild one consistent run view](043-project-run-events/spec.md) | W12b | [Tasks](043-project-run-events/tasks.md) |
| [044 · Follow specialists in the original chat](044-show-team-chat/spec.md) | W12b | [Tasks](044-show-team-chat/tasks.md) |
| [045 · Inspect the live Workflow tab](045-inspect-workflow/spec.md) | W13a | [Tasks](045-inspect-workflow/tasks.md) |
| [046 · Inspect linked evidence safely](046-inspect-artifacts/spec.md) | W13a | [Tasks](046-inspect-artifacts/tasks.md) |
| [047 · Search and reopen run history](047-browse-history/spec.md) | W13b | [Tasks](047-browse-history/tasks.md) |
| [048 · Rerun a historical workflow](048-rerun-snapshot/spec.md) | W13b | [Tasks](048-rerun-snapshot/tasks.md) |
| [049 · Preview a redacted run export](049-export-evidence/spec.md) | W13b | [Tasks](049-export-evidence/tasks.md) |
| [050 · Remove selected inactive history](050-remove-history/spec.md) | W13b | [Tasks](050-remove-history/tasks.md) |
| [051 · Configure team defaults and grants](051-configure-project/spec.md) | W11a | [Tasks](051-configure-project/tasks.md) |
| [052 · Connect a local owner when required](052-bridge-local-owner/spec.md) | W04b | [Tasks](052-bridge-local-owner/tasks.md) |
| [053 · Install Orchestra once per user](053-install-windows/spec.md) | W14a | [Tasks](053-install-windows/tasks.md) |
| [054 · Recover installation and upgrades](054-upgrade-windows/spec.md) | W14b | [Tasks](054-upgrade-windows/tasks.md) |
| [055 · Remove Orchestra without disturbing T3](055-uninstall-windows/spec.md) | W14b | [Tasks](055-uninstall-windows/tasks.md) |
| [056 · Qualify the first Windows pilot](056-qualify-release/spec.md) | W15a | [Tasks](056-qualify-release/tasks.md) |
