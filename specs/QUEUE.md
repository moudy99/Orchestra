# Orchestra implementation queue

[Full plan](../docs/FULL_PLAN.md) · [Architecture](../docs/IMPLEMENTATION.md) · [Coding rules](../docs/implementation/coding.md) · [How to work on one branch](../docs/SPEC_HANDOFF.md)

**First implementation** — [007 · Approve one requirements draft](007-approve-scope/spec.md). Begin with [T001](007-approve-scope/tasks.md) on `007-approve-scope`. [008](008-decode-reports/spec.md) can proceed independently. In parallel with offline development, complete [001 T003](001-t3-integration/tasks.md) and its [two proof tracks](001-t3-integration/proof-matrix.md).

This branch is a local reading copy of the product plan and the initial specifications. Each numbered branch from 007 onward contains exactly one new specification based on main. Use the branch named in its row for the implementation and PR. Never submit the reading copy as a PR. After feature work begins, use that branch’s progress log and the latest merged history as the source of truth.

### How to read the queue

- All 50 new specifications are drafts with **implementation pending**. Numbers identify work. The prerequisites determine whether a feature can begin.
- A reference to 001 requires the capability it actually proves. Ordinary offline cases can use a fixture. A failed composer experiment blocks native activation even if the run engine works.
- 052 applies only if a local owner is selected. If T3 qualifies as the sole execution owner, skip 052 and record why in 024. If neither qualifies, keep live execution off.
- W references the [product backlog](../docs/FULL_PLAN.md#specification-backlog). A references the [acceptance matrix](../docs/DELIVERY.md#acceptance-scenarios). Each row’s quickstart includes its parent cases.

## Existing host investigation

| Plan | Active spec | Tasks | Decision |
| --- | --- | --- | --- |
| W01a | [001 · Composer](001-t3-integration/spec.md) | T003–T006, T009 | Can the original composer expose and remove an action safely? |
| W01b | [001 · Authority](001-t3-integration/plan.md) | T007–T008, T010–T011 | Can official interfaces prove actor, model, recovery and durable operations? |

## 01 · Trusted inputs and evidence

Approve scope and verify the provenance, integrity and visibility of specialist reports.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [007-approve-scope](007-approve-scope/spec.md) · Approve one requirements draft | W02a | Independent | A04, A05, A07 | [Plan](007-approve-scope/plan.md) · [Tasks](007-approve-scope/tasks.md) · [Review](007-approve-scope/analysis.md) |
| [008-decode-reports](008-decode-reports/spec.md) · Validate specialist reports | W02b | Independent | A05, A09, A10 | [Plan](008-decode-reports/plan.md) · [Tasks](008-decode-reports/tasks.md) · [Review](008-decode-reports/analysis.md) |
| [009-correlate-results](009-correlate-results/spec.md) · Correlate replies to the active attempt | W02b | [008](008-decode-reports/spec.md) | A03, A05, A10 | [Plan](009-correlate-results/plan.md) · [Tasks](009-correlate-results/tasks.md) · [Review](009-correlate-results/analysis.md) |
| [010-store-artifacts](010-store-artifacts/spec.md) · Save immutable handoff evidence | W03a | [008](008-decode-reports/spec.md) | A06, A16 | [Plan](010-store-artifacts/plan.md) · [Tasks](010-store-artifacts/tasks.md) · [Review](010-store-artifacts/analysis.md) |
| [011-scope-handoffs](011-scope-handoffs/spec.md) · Restrict each agent's handoff | W03b | [009](009-correlate-results/spec.md), [010](010-store-artifacts/spec.md) | A06, A16, A17 | [Plan](011-scope-handoffs/plan.md) · [Tasks](011-scope-handoffs/tasks.md) · [Review](011-scope-handoffs/analysis.md) |

## 02 · Durable decisions

Start once, record deterministic transitions, dispatch work and reconcile interruptions.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [012-start-run](012-start-run/spec.md) · Freeze a run at submission | W04a | [007](007-approve-scope/spec.md), [010](010-store-artifacts/spec.md) | A07, A18 | [Plan](012-start-run/plan.md) · [Tasks](012-start-run/tasks.md) · [Review](012-start-run/analysis.md) |
| [013-journal-transitions](013-journal-transitions/spec.md) · Commit ordered state transitions | W04a | [012](012-start-run/spec.md) | A07, A08, A14 | [Plan](013-journal-transitions/plan.md) · [Tasks](013-journal-transitions/tasks.md) · [Review](013-journal-transitions/analysis.md) |
| [014-claim-assignments](014-claim-assignments/spec.md) · Claim and dispatch one assignment | W04b | [009](009-correlate-results/spec.md), [013](013-journal-transitions/spec.md) | A03, A08 | [Plan](014-claim-assignments/plan.md) · [Tasks](014-claim-assignments/tasks.md) · [Review](014-claim-assignments/analysis.md) |
| [015-accept-results](015-accept-results/spec.md) · Settle verified work once | W04b | [011](011-scope-handoffs/spec.md), [014](014-claim-assignments/spec.md) | A05, A08, A10 | [Plan](015-accept-results/plan.md) · [Tasks](015-accept-results/tasks.md) · [Review](015-accept-results/analysis.md) |
| [016-control-run](016-control-run/spec.md) · Pause, resume and cancel safely | W04c | [015](015-accept-results/spec.md) | A08, A14 | [Plan](016-control-run/plan.md) · [Tasks](016-control-run/tasks.md) · [Review](016-control-run/analysis.md) |

## 03 · Quality gates

Score every finding, join testers, validate aliases and enforce finite loop and time budgets.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [017-score-reviews](017-score-reviews/spec.md) · Route reviewed findings | W05a | [008](008-decode-reports/spec.md), [013](013-journal-transitions/spec.md) | A06, A09 | [Plan](017-score-reviews/plan.md) · [Tasks](017-score-reviews/tasks.md) · [Review](017-score-reviews/analysis.md) |
| [018-join-testers](018-join-testers/spec.md) · Join independent tester reports | W05b | [015](015-accept-results/spec.md), [017](017-score-reviews/spec.md) | A10, A14 | [Plan](018-join-testers/plan.md) · [Tasks](018-join-testers/tasks.md) · [Review](018-join-testers/analysis.md) |
| [019-validate-defects](019-validate-defects/spec.md) · Adjudicate tester defects | W05b | [018](018-join-testers/spec.md) | A11, A12 | [Plan](019-validate-defects/plan.md) · [Tasks](019-validate-defects/tasks.md) · [Review](019-validate-defects/analysis.md) |
| [020-bound-corrections](020-bound-corrections/spec.md) · Bound correction rounds | W05c | [016](016-control-run/spec.md), [017](017-score-reviews/spec.md), [019](019-validate-defects/spec.md) | A09, A11, A12 | [Plan](020-bound-corrections/plan.md) · [Tasks](020-bound-corrections/tasks.md) · [Review](020-bound-corrections/analysis.md) |
| [021-budget-work](021-budget-work/spec.md) · Account for visits and active time | W05c | [014](014-claim-assignments/spec.md), [016](016-control-run/spec.md), [020](020-bound-corrections/spec.md) | A12, A14 | [Plan](021-budget-work/plan.md) · [Tasks](021-budget-work/tasks.md) · [Review](021-budget-work/analysis.md) |

## 04 · Model routing and ownership

Resolve grants, test failover and select a single safe authority. If 024 chooses a local owner, schedule 052 between 025 and 026.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [022-bind-roles](022-bind-roles/spec.md) · Resolve role permissions and prompts | W06a | [001](001-t3-integration/spec.md), [011](011-scope-handoffs/spec.md), [012](012-start-run/spec.md) | A03, A17 | [Plan](022-bind-roles/plan.md) · [Tasks](022-bind-roles/tasks.md) · [Review](022-bind-roles/analysis.md) |
| [023-fallback-models](023-fallback-models/spec.md) · Switch models on proven capacity loss | W06b | [014](014-claim-assignments/spec.md), [021](021-budget-work/spec.md), [022](022-bind-roles/spec.md) | A03, A13, A17 | [Plan](023-fallback-models/plan.md) · [Tasks](023-fallback-models/tasks.md) · [Review](023-fallback-models/analysis.md) |
| [024-select-run-owner](024-select-run-owner/spec.md) · Verify a single durable execution owner | W04b | [001](001-t3-integration/spec.md), [013](013-journal-transitions/spec.md), [015](015-accept-results/spec.md), [016](016-control-run/spec.md) | A03, A07, A08, A14 | [Plan](024-select-run-owner/plan.md) · [Tasks](024-select-run-owner/tasks.md) · [Review](024-select-run-owner/analysis.md) |
| [025-persist-run-state](025-persist-run-state/spec.md) · Persist the selected run journal | W04b | [024](024-select-run-owner/spec.md) | A07, A08, A14, A16 | [Plan](025-persist-run-state/plan.md) · [Tasks](025-persist-run-state/tasks.md) · [Review](025-persist-run-state/analysis.md) |
| [026-connect-t3-agents](026-connect-t3-agents/spec.md) · Connect a verified T3 assignment | W06a | [001](001-t3-integration/spec.md), [022](022-bind-roles/spec.md), [023](023-fallback-models/spec.md), [025](025-persist-run-state/spec.md) + 052 if local | A03, A04, A08, A13, A17 | [Plan](026-connect-t3-agents/plan.md) · [Tasks](026-connect-t3-agents/tasks.md) · [Review](026-connect-t3-agents/analysis.md) |

## 05 · Full Team vertical slice

Interview, approve, write a plan, isolate edits, create and review local commits, test and report.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [027-interview-user](027-interview-user/spec.md) · Clarify requirements across drafts | W07a | [007](007-approve-scope/spec.md), [011](011-scope-handoffs/spec.md), [016](016-control-run/spec.md), [022](022-bind-roles/spec.md) | A04, A05 | [Plan](027-interview-user/plan.md) · [Tasks](027-interview-user/tasks.md) · [Review](027-interview-user/analysis.md) |
| [028-write-plans](028-write-plans/spec.md) · Turn approved scope into a plan | W07b | [017](017-score-reviews/spec.md), [019](019-validate-defects/spec.md), [027](027-interview-user/spec.md) | A04, A06 | [Plan](028-write-plans/plan.md) · [Tasks](028-write-plans/tasks.md) · [Review](028-write-plans/analysis.md) |
| [029-isolate-workspace](029-isolate-workspace/spec.md) · Prepare an isolated writable workspace | W08a | [016](016-control-run/spec.md), [025](025-persist-run-state/spec.md), [028](028-write-plans/spec.md) | A14, A15 | [Plan](029-isolate-workspace/plan.md) · [Tasks](029-isolate-workspace/tasks.md) · [Review](029-isolate-workspace/analysis.md) |
| [030-verify-commit](030-verify-commit/spec.md) · Verify one local implementation commit | W08b | [014](014-claim-assignments/spec.md), [029](029-isolate-workspace/spec.md) | A08, A14, A15 | [Plan](030-verify-commit/plan.md) · [Tasks](030-verify-commit/tasks.md) · [Review](030-verify-commit/analysis.md) |
| [031-review-revisions](031-review-revisions/spec.md) · Review and repair a changed revision | W09a | [017](017-score-reviews/spec.md), [020](020-bound-corrections/spec.md), [021](021-budget-work/spec.md), [023](023-fallback-models/spec.md), [030](030-verify-commit/spec.md) | A09, A12, A13 | [Plan](031-review-revisions/plan.md) · [Tasks](031-review-revisions/tasks.md) · [Review](031-review-revisions/analysis.md) |
| [032-exercise-team](032-exercise-team/spec.md) · Run the Full Team correction journey | W09b | [018](018-join-testers/spec.md), [019](019-validate-defects/spec.md), [026](026-connect-t3-agents/spec.md), [031](031-review-revisions/spec.md) | A10, A11, A12, A14, A15 | [Plan](032-exercise-team/plan.md) · [Tasks](032-exercise-team/tasks.md) · [Review](032-exercise-team/analysis.md) |
| [033-finalize-run](033-finalize-run/spec.md) · Produce a verified final report | W09b | [010](010-store-artifacts/spec.md), [011](011-scope-handoffs/spec.md), [032](032-exercise-team/spec.md) | A10, A11, A16, A17 | [Plan](033-finalize-run/plan.md) · [Tasks](033-finalize-run/tasks.md) · [Review](033-finalize-run/analysis.md) |

## 06 · Authoring

Start the offline design track with 034 after 008. Keep workflow validation and saved drafts independent of host registration.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [034-version-workflows](034-version-workflows/spec.md) · Version an editable team definition | W10a | [008](008-decode-reports/spec.md) | A18, A22 | [Plan](034-version-workflows/plan.md) · [Tasks](034-version-workflows/tasks.md) · [Review](034-version-workflows/analysis.md) |
| [035-compile-graph](035-compile-graph/spec.md) · Compile safe decisions and loops | W10b | [020](020-bound-corrections/spec.md), [021](021-budget-work/spec.md), [034](034-version-workflows/spec.md) | A18, A19 | [Plan](035-compile-graph/plan.md) · [Tasks](035-compile-graph/tasks.md) · [Review](035-compile-graph/analysis.md) |
| [036-manage-library](036-manage-library/spec.md) · Manage saved teams | W11a | [035](035-compile-graph/spec.md) | A18, A20, A22 | [Plan](036-manage-library/plan.md) · [Tasks](036-manage-library/tasks.md) · [Review](036-manage-library/analysis.md) |
| [037-exchange-workflows](037-exchange-workflows/spec.md) · Import and export a portable team | W11a | [036](036-manage-library/spec.md) | A17, A18, A19 | [Plan](037-exchange-workflows/plan.md) · [Tasks](037-exchange-workflows/tasks.md) · [Review](037-exchange-workflows/analysis.md) |
| [038-edit-assignments](038-edit-assignments/spec.md) · Edit agents and step overrides | W11b | [022](022-bind-roles/spec.md), [036](036-manage-library/spec.md) | A18, A20 | [Plan](038-edit-assignments/plan.md) · [Tasks](038-edit-assignments/tasks.md) · [Review](038-edit-assignments/analysis.md) |
| [039-edit-routes](039-edit-routes/spec.md) · Build teams by graph or keyboard | W11b | [035](035-compile-graph/spec.md), [038](038-edit-assignments/spec.md) | A18, A19, A20 | [Plan](039-edit-routes/plan.md) · [Tasks](039-edit-routes/tasks.md) · [Review](039-edit-routes/analysis.md) |
| [040-recover-drafts](040-recover-drafts/spec.md) · Recover unfinished editor work | W11b | [036](036-manage-library/spec.md), [039](039-edit-routes/spec.md) | A18, A20 | [Plan](040-recover-drafts/plan.md) · [Tasks](040-recover-drafts/tasks.md) · [Review](040-recover-drafts/analysis.md) |

## 07 · Inside T3 Code

The composer requires a positive W01a result. Event projection can be exercised separately before that decision.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [041-register-composer](041-register-composer/spec.md) · Register Orchestra beside the model picker | W12a | [001](001-t3-integration/spec.md), [033](033-finalize-run/spec.md), [040](040-recover-drafts/spec.md) | A01, A02, A20 | [Plan](041-register-composer/plan.md) · [Tasks](041-register-composer/tasks.md) · [Review](041-register-composer/analysis.md) |
| [042-capture-request](042-capture-request/spec.md) · Submit exactly one team request | W12a | [012](012-start-run/spec.md), [022](022-bind-roles/spec.md), [041](041-register-composer/spec.md) | A01, A07, A20 | [Plan](042-capture-request/plan.md) · [Tasks](042-capture-request/tasks.md) · [Review](042-capture-request/analysis.md) |
| [043-project-run-events](043-project-run-events/spec.md) · Rebuild one consistent run view | W12b | [013](013-journal-transitions/spec.md), [015](015-accept-results/spec.md), [026](026-connect-t3-agents/spec.md) | A03, A14, A21 | [Plan](043-project-run-events/plan.md) · [Tasks](043-project-run-events/tasks.md) · [Review](043-project-run-events/analysis.md) |
| [044-show-team-chat](044-show-team-chat/spec.md) · Follow specialists in the original chat | W12b | [027](027-interview-user/spec.md), [042](042-capture-request/spec.md), [043](043-project-run-events/spec.md) | A03, A04, A21 | [Plan](044-show-team-chat/plan.md) · [Tasks](044-show-team-chat/tasks.md) · [Review](044-show-team-chat/analysis.md) |
| [045-inspect-workflow](045-inspect-workflow/spec.md) · Inspect the live Workflow tab | W13a | [016](016-control-run/spec.md), [043](043-project-run-events/spec.md), [044](044-show-team-chat/spec.md) | A14, A20, A21 | [Plan](045-inspect-workflow/plan.md) · [Tasks](045-inspect-workflow/tasks.md) · [Review](045-inspect-workflow/analysis.md) |
| [046-inspect-artifacts](046-inspect-artifacts/spec.md) · Inspect linked evidence safely | W13a | [011](011-scope-handoffs/spec.md), [033](033-finalize-run/spec.md), [045](045-inspect-workflow/spec.md) | A16, A17, A21 | [Plan](046-inspect-artifacts/plan.md) · [Tasks](046-inspect-artifacts/tasks.md) · [Review](046-inspect-artifacts/analysis.md) |
| [047-browse-history](047-browse-history/spec.md) · Search and reopen run history | W13b | [033](033-finalize-run/spec.md), [036](036-manage-library/spec.md), [046](046-inspect-artifacts/spec.md) | A21, A22 | [Plan](047-browse-history/plan.md) · [Tasks](047-browse-history/tasks.md) · [Review](047-browse-history/analysis.md) |
| [048-rerun-snapshot](048-rerun-snapshot/spec.md) · Rerun a historical workflow | W13b | [012](012-start-run/spec.md), [016](016-control-run/spec.md), [023](023-fallback-models/spec.md), [047](047-browse-history/spec.md) | A07, A14, A22 | [Plan](048-rerun-snapshot/plan.md) · [Tasks](048-rerun-snapshot/tasks.md) · [Review](048-rerun-snapshot/analysis.md) |

## 08 · Project ownership

Export or delete evidence deliberately, manage project grants and use the local bridge only when selected.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [049-export-evidence](049-export-evidence/spec.md) · Preview a redacted run export | W13b | [046](046-inspect-artifacts/spec.md), [047](047-browse-history/spec.md) | A17, A23 | [Plan](049-export-evidence/plan.md) · [Tasks](049-export-evidence/tasks.md) · [Review](049-export-evidence/analysis.md) |
| [050-remove-history](050-remove-history/spec.md) · Remove selected inactive history | W13b | [047](047-browse-history/spec.md), [049](049-export-evidence/spec.md) | A16, A23, A25 | [Plan](050-remove-history/plan.md) · [Tasks](050-remove-history/tasks.md) · [Review](050-remove-history/analysis.md) |
| [051-configure-project](051-configure-project/spec.md) · Configure team defaults and grants | W11a | [022](022-bind-roles/spec.md), [036](036-manage-library/spec.md), [043](043-project-run-events/spec.md) | A13, A17, A20, A22 | [Plan](051-configure-project/plan.md) · [Tasks](051-configure-project/tasks.md) · [Review](051-configure-project/analysis.md) |
| [052-bridge-local-owner](052-bridge-local-owner/spec.md) · Connect a local owner when required | W04b | [001](001-t3-integration/spec.md), [024](024-select-run-owner/spec.md), [025](025-persist-run-state/spec.md) | A03, A04, A07, A14, A17, A21 | [Plan](052-bridge-local-owner/plan.md) · [Tasks](052-bridge-local-owner/tasks.md) · [Review](052-bridge-local-owner/analysis.md) |

## 09 · Windows pilot

Demonstrate installation, independent updates and clean removal before the controlled release decision.

| Feature branch and spec | Work | Depends on | Acceptance | Implementation |
| --- | --- | --- | --- | --- |
| [053-install-windows](053-install-windows/spec.md) · Install Orchestra once per user | W14a | [001](001-t3-integration/spec.md), [041](041-register-composer/spec.md), [042](042-capture-request/spec.md), [051](051-configure-project/spec.md) + 052 if local | A01, A02, A24 | [Plan](053-install-windows/plan.md) · [Tasks](053-install-windows/tasks.md) · [Review](053-install-windows/analysis.md) |
| [054-upgrade-windows](054-upgrade-windows/spec.md) · Recover installation and upgrades | W14b | [025](025-persist-run-state/spec.md), [047](047-browse-history/spec.md), [053](053-install-windows/spec.md) | A02, A08, A24 | [Plan](054-upgrade-windows/plan.md) · [Tasks](054-upgrade-windows/tasks.md) · [Review](054-upgrade-windows/analysis.md) |
| [055-uninstall-windows](055-uninstall-windows/spec.md) · Remove Orchestra without disturbing T3 | W14b | [050](050-remove-history/spec.md), [053](053-install-windows/spec.md), [054](054-upgrade-windows/spec.md) | A23, A25 | [Plan](055-uninstall-windows/plan.md) · [Tasks](055-uninstall-windows/tasks.md) · [Review](055-uninstall-windows/analysis.md) |
| [056-qualify-release](056-qualify-release/spec.md) · Qualify the first Windows pilot | W15a | [001](001-t3-integration/spec.md), [032](032-exercise-team/spec.md), [033](033-finalize-run/spec.md), [044](044-show-team-chat/spec.md), [045](045-inspect-workflow/spec.md), [046](046-inspect-artifacts/spec.md), [048](048-rerun-snapshot/spec.md), [049](049-export-evidence/spec.md), [050](050-remove-history/spec.md), [051](051-configure-project/spec.md), [054](054-upgrade-windows/spec.md), [055](055-uninstall-windows/spec.md) + 052 if local | A01–A25 | [Plan](056-qualify-release/plan.md) · [Tasks](056-qualify-release/tasks.md) · [Review](056-qualify-release/analysis.md) |
