# Specification register

[Documentation](../docs/README.md) · [How to contribute](../CONTRIBUTING.md) · [Open PRs](https://github.com/moudy99/Orchestra/pulls)

[002 · Full Team role library](002-full-team/spec.md) — editable prompts and skills.

Each feature has a named branch and dedicated PR. Its entry appears on that branch and becomes visible on main after merge. See [the full plan](../docs/FULL_PLAN.md).

| Spec                              | Scope                                                      | Status                |
| --------------------------------- | ---------------------------------------------------------- | --------------------- |
| [006](006-review-gate/spec.md)    | Protect main, classify findings and gate automated updates | Neon repairs disabled |
| [001](001-t3-integration/spec.md) | T3 activation, compatibility and execution ownership       | Decided on 0.1.16     |
| [003](003-pr-review/spec.md)      | Build validation and advisory OpenCode review              | Implemented           |
| [004](004-workflow-guide/spec.md) | Full Team diagram and interactive walkthrough              | Browser tested        |
| [005](005-review-skills/spec.md)  | Diagnose missing reviews and triage findings               | Contributor skills    |

- [007-approve-scope](007-approve-scope/spec.md) · Approve one requirements draft · W02a · [Offline decision and tests](../docs/SCOPE_APPROVAL.md)

- [008-decode-reports](008-decode-reports/spec.md) · Validate specialist reports · W02b · [Offline decoder](008-decode-reports/contracts/behavior.md)

- [009-correlate-results](009-correlate-results/spec.md) · Correlate replies to the active attempt · W02b · [Offline correlation](009-correlate-results/progress.md)

- [010-store-artifacts](010-store-artifacts/spec.md) · Save immutable handoff evidence · W03a · [Offline artifact store](010-store-artifacts/progress.md)

- [011-scope-handoffs](011-scope-handoffs/spec.md) · Restrict each agent's handoff · W03b · [Offline handoff scope](011-scope-handoffs/progress.md)

- [012-start-run](012-start-run/spec.md) · Freeze a run at submission · W04a · [Offline run start](012-start-run/progress.md)

- [013-journal-transitions](013-journal-transitions/spec.md) · Commit ordered state transitions · W04a · [Offline journal](013-journal-transitions/progress.md)

- [014-claim-assignments](014-claim-assignments/spec.md) · Claim and dispatch one assignment · W04b · [Offline dispatch](014-claim-assignments/progress.md)

- [015-accept-results](015-accept-results/spec.md) · Settle verified work once · W04b · [Offline settlement](015-accept-results/progress.md)

- [016-control-run](016-control-run/spec.md) · Pause, resume and cancel safely · W04c · [Offline run control](016-control-run/progress.md)

- [017-score-reviews](017-score-reviews/spec.md) · Route reviewed findings · W05a · [Offline scoring](017-score-reviews/progress.md)

- [018-join-testers](018-join-testers/spec.md) · Join independent tester reports · W05b · [Offline tester join](018-join-testers/progress.md)

- [019-validate-defects](019-validate-defects/spec.md) · Adjudicate tester defects · W05b · [Offline defect decisions](019-validate-defects/progress.md)

- [020-bound-corrections](020-bound-corrections/spec.md) · Bound correction rounds · W05c · [Offline correction limits](020-bound-corrections/progress.md)

- [021-bind-models](021-bind-models/spec.md) · Budget work and bind roles to models · W05c, W06a, W06b · [Offline checks](021-bind-models/progress.md)
- [022-own-runs](022-own-runs/spec.md) · Own and persist each run durably · W04b · [Offline checks](022-own-runs/progress.md)
- [023-connect-and-plan](023-connect-and-plan/spec.md) · Connect agents, clarify scope and plan work · W06a, W07a, W07b · [Offline checks](023-connect-and-plan/progress.md)
- [024-deliver-changes](024-deliver-changes/spec.md) · Isolate, verify and review a change · W08a–W09a · [Merged, T023 open](024-deliver-changes/progress.md)
- [025-complete-runs](025-complete-runs/spec.md) · Complete a Full Team run and rebuild its view · W09b, W12b · [Implemented offline, views in review](025-complete-runs/progress.md)
- [026-define-teams](026-define-teams/spec.md) · Version, compile and manage team definitions · W10a–W11a · [Implemented offline, library view waits for 001](026-define-teams/progress.md)
- [027-author-teams](027-author-teams/spec.md) · Exchange teams and edit agents and routes · W11a–W11b · [Implemented offline, designer views wait for 001](027-author-teams/progress.md)
- [028-start-runs](028-start-runs/spec.md) · Recover drafts and start runs from the composer · W11b–W12a · [Implemented offline, composer views wait for 001](028-start-runs/progress.md)
- [029-follow-runs](029-follow-runs/spec.md) · Follow live runs and configure project defaults · W11a, W12b–W13a · [Implemented offline, run views wait for 001](029-follow-runs/progress.md)
- [030-inspect-history](030-inspect-history/spec.md) · Inspect and rerun run history · W13a–W13b · [Implemented offline, views wait for 001](030-inspect-history/progress.md)
- [031-records-and-install](031-records-and-install/spec.md) · Export and remove run records and install Orchestra · W13b, W14a · [Implemented offline, live install waits for 001](031-records-and-install/progress.md)
- [032-qualify-pilot](032-qualify-pilot/spec.md) · Upgrade, uninstall and qualify the Windows pilot · W14b, W15a · [Implemented offline, pilot unqualified until 001](032-qualify-pilot/progress.md)
- [033-ship-live-extension](033-ship-live-extension/spec.md) · Ship the live Full Team extension for Windows · W15b · [Pilot, observed on T3 Code 0.1.16](033-ship-live-extension/progress.md)
- [034-npm-installer](034-npm-installer/spec.md) · Install Orchestra from npm with an interactive terminal · W15b · [Published as 1.1.0 on npm](034-npm-installer/progress.md)
- [035-orchestration-library](035-orchestration-library/spec.md) · Durable orchestration library and the document additions · 2.0 phases 1 and 2 · [Implemented offline, phase 0 spike recorded](035-orchestration-library/progress.md)
- [036-generic-engine](036-generic-engine/spec.md) · One generic engine that runs any compiled orchestration · 2.0 phase 3 · [Merged](036-generic-engine/progress.md)
- [037-install-orchestrations](037-install-orchestrations/spec.md) · Install several orchestrations, seed the library and publish it · 2.0 phase 4 · [Merged](037-install-orchestrations/progress.md)
- [038-composer-orchestra](038-composer-orchestra/spec.md) · Composer switch, first-send start, live panel and step notices · 2.0 phase 5 · [Merged](038-composer-orchestra/progress.md)
- 039-settings-orchestra · Settings page: the list, details, the default and history · 2.0 phase 6 · Closed without merging ([PR 73](https://github.com/moudy99/Orchestra/pull/73)): the Orchestra window in 038 replaces it
- [040-design-orchestrations](040-design-orchestrations/spec.md) · `/add-orch` and `/edit-orch`: design orchestrations through chat · 2.0 phase 7 · [Merged, live check open](040-design-orchestrations/progress.md)
- [041-release-two](041-release-two/spec.md) · Release Orchestra 2.0.0: notes, version and the npm release · 2.0 phase 8 · [Released](041-release-two/progress.md)
- [042-agent-mode-and-notices](042-agent-mode-and-notices/spec.md) · 2.0.1: read-only agents follow the thread mode with a Git check, agent approvals in the main thread, notices under the call, per-thread switch · after 041 · [Released](042-agent-mode-and-notices/progress.md)
- [043-questions-in-thread](043-questions-in-thread/spec.md) · 2.0.2: workflow questions answered in the main thread, an activity dot on the button, agent steps only in the window · after 042 · [Released](043-questions-in-thread/progress.md)
- [044-thread-conductor](044-thread-conductor/spec.md) · 3.0 part 1: the main thread conducts the run, each agent is a T3 subagent, and the `orchestra-run` command decides the next step · after 043 · [Merged](044-thread-conductor/progress.md)
- [045-composer-conducts](045-composer-conducts/spec.md) · 3.0 part 2: the Orchestra button's call goes to the conductor, the installer ships `orchestra-run`, and the 2.0 run workflow is no longer registered · after 044 · [Merged](045-composer-conducts/progress.md)
- [046-direct-questions](046-direct-questions/spec.md) · 3.0 part 3: the analyst's open questions are asked directly, and a draft with nothing open goes on without an approval · after 045 · [Merged](046-direct-questions/progress.md)
- [047-runs-in-window](047-runs-in-window/spec.md) · 3.0 part 4: the Orchestra window lists conducted runs with each agent's model, times and result, the menu names the agent working now, and the thread notices are removed · after 046 · [Merged](047-runs-in-window/progress.md)
- [048-plain-folders](048-plain-folders/spec.md) · 3.0 part 5: a run works in a folder that is not under Git, with no branch and no commit, and a Git repository runs as before and still needs a commit · after 047 · [Merged](048-plain-folders/progress.md)
- [049-menu-redesign](049-menu-redesign/spec.md) · 3.0 part 6: the Orchestra menu shows a card for the thread's run, the route of the chosen orchestration with each step's state, and the thread as the conductor with the composer's model · after 048 · [Merged](049-menu-redesign/progress.md)
- [050-slash-menu](050-slash-menu/spec.md) · 3.0 part 7: `/add-orch` and `/edit-orch` are listed when `/` is typed in the composer, for every provider · after 049 · [Merged](050-slash-menu/progress.md)
- [051-designer-and-next-run](051-designer-and-next-run/spec.md) · 3.0 part 8: `/edit-orch` alone lists the orchestrations to pick from, `/add-orch` alone is a guided design, and with Orchestra on a message after a finished run starts the next run in the same thread · after 050 · [Merged, live check open](051-designer-and-next-run/progress.md)
- [053-save-in-thread](053-save-in-thread/spec.md) · 3.0 part 9: the designer asks in the thread whether to save, the save workflow and the window's workflow page are removed · after 051 · [Merged](053-save-in-thread/progress.md)
- [054-agent-role-names](054-agent-role-names/spec.md) · 3.0 part 10: the designer names every agent with its role, so the Orchestra menu shows a role beside each agent as it does for the Full Team · after 053 · [Merged](054-agent-role-names/progress.md)
- [052-release-three](052-release-three/spec.md) · Release Orchestra 3.0.0: both READMEs, the version and the npm release · after 051 · [Released](052-release-three/progress.md)
- [055-delete-orchestration](055-delete-orchestration/spec.md) · After 3.0.0: a Delete button in the Orchestra window archives an orchestration after a confirm dialog, by a fixed command in a T3 Code terminal · after 052 · [Merged](055-delete-orchestration/progress.md)
- [056-how-to-examples](056-how-to-examples/spec.md) · After 3.0.0: the How to add tab shows, in a Create one and a Change one tab, a numbered prompt for a team of 4 and an `/edit-orch` prompt, each with the result as the menu shows it, and the Orchestra window gets motion; sets 3.1.0 · after 055 · [Released](056-how-to-examples/progress.md)
- [057-menu-style](057-menu-style/spec.md) · After 3.1.0: a simple Orchestra menu whose picker shows each orchestration's number of agents, and the colours added in 3.1 follow the theme · after 056 · [Released](057-menu-style/progress.md)
- [058-orchestra-logo](058-orchestra-logo/spec.md) · After 3.1.1: an Orchestra logo in the composer button, the Orchestra window and beside each thread in the sidebar that uses Orchestra · after 057 · [Released](058-orchestra-logo/progress.md)
- [059-stop-run](059-stop-run/spec.md) · After 3.2.0: a run ends when its thread stops, `orchestra-run stop`, the Orchestra menu rebuilt with an off state, and the installer's logo · after 058 · [Released](059-stop-run/progress.md)
- [060-button-size](060-button-size/spec.md) · After 3.2.1: the Orchestra button wears a flowing ring in the logo's colours when on, instead of a tint · after 059 · [Released](060-button-size/progress.md)
- [061-shell-for-agents](061-shell-for-agents/spec.md) · After 3.2.2: the installer puts Git's `sh` on the user PATH so any composer model, GLM included, can lead a run, and a bigger logo · after 060 · [Released](061-shell-for-agents/progress.md)
- [062-agent-history](062-agent-history/spec.md) · After 3.2.3: every Orchestra agent's card stays in the thread after it finishes, instead of folding behind "Worked for …" · after 061 · [Released](062-agent-history/progress.md)
- [063-menu-timeline](063-menu-timeline/spec.md) · After 3.3.0: the Orchestra menu lists only the agents, marks the one working, lines their models up and the window logo plays on open · after 062 · [Released](063-menu-timeline/progress.md)
- [064-run-fidelity](064-run-fidelity/spec.md) · After 3.2.4: correction rounds get each accepted issue in full, the Runs screen shows every step's task and full result, retried attempts count toward the time limit with a retry limit, and the judge survives prose and raw line breaks · after 062 · [In progress](064-run-fidelity/progress.md)
- [065-quiet-call](065-quiet-call/spec.md) · After 3.3.1: a sent Orchestra call shows only the logo, the orchestration's name and the request · after 063 · [In progress](065-quiet-call/progress.md)
- [066-resume-team](066-resume-team/spec.md) · Reuse discovery and continue an interrupted team in the same thread · after 065 · [Released](066-resume-team/progress.md)
- [067-dev-squad](067-dev-squad/spec.md) · Dev Squad, a three-agent default team: Walter plans once, the user approves, Jesse builds, Gus reviews with one correction round · after 066 · [Released](067-dev-squad/progress.md)
- [068-lean-handoffs](068-lean-handoffs/spec.md) · Send the plan, code map and findings once, focus the recheck on the fix commits, lean design advice and a FORCE_COLOR-safe installer · after 067 · [Released](068-lean-handoffs/progress.md)
- [069-correction-count](069-correction-count/spec.md) · Report a forward fix step, such as Dev Squad's, as a correction round · after 068 · [Released](069-correction-count/progress.md)
- [070-reuse-button](070-reuse-button/spec.md) · Keep the button across upgrades through a stable entry and a source fingerprint, a build progress line, Alt hints and a safe uninstall · after 069 · [Released](070-reuse-button/progress.md)
- [071-fast-first-install](071-fast-first-install/spec.md) · Set up the first button in about a minute from T3 Code's own client and a 6 MB checked download, with the local build as fallback · after 070 · [Released](071-fast-first-install/progress.md)
- [072-macos-support](072-macos-support/spec.md) · Install and build the button on macOS: home folder, POSIX launchers, archive lookup, short setup lock and POSIX entry matching · after 071 · [Ready for PR](072-macos-support/progress.md)
