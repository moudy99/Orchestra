# Orchestra documentation

[Project overview](../README.md) · [Current handoff](HANDOFF.md) · [Contribution rules](../CONTRIBUTING.md)

| Topic                               | Canonical reference                                                   | Update when                                                                    |
| ----------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Why 007 starts before 001 finishes  | [Implementation order and approval example](SCOPE_APPROVAL.md)        | Host evidence, scope approval or prerequisites change                          |
| Specialist handoffs                 | [Report contract](../specs/008-decode-reports/contracts/behavior.md)  | Report fields, validation or diagnostics change                                |
| Installing and using Orchestra      | [Setup and how to use](GUIDE.md)                                      | The installer, the Orchestra menu or a run step changes                        |
| Team context and recovery           | [Continue the same team run](../specs/066-resume-team/spec.md)        | Shared discovery, interruptions or child recovery change                       |
| Dev Squad                           | [Three-agent default team](../specs/067-dev-squad/spec.md)            | The built-in teams, plan approval or the default orchestration change          |
| Lean handoffs                       | [Send each handoff once](../specs/068-lean-handoffs/spec.md)          | What each agent receives, recheck scope or designer advice change              |
| Correction count                    | [Count every correction round](../specs/069-correction-count/spec.md) | How fix rounds are counted or reported changes                                 |
| Button reuse                        | [Keep the button across upgrades](../specs/070-reuse-button/spec.md)  | The button entry, its reuse rule, the build display or uninstall checks change |
| Quick first install                 | [Fast first install](../specs/071-fast-first-install/spec.md)         | The overlay format, its release steps or the fallback change                   |
| macOS support                       | [Install and build on macOS](../specs/072-macos-support/spec.md)      | Platform paths, launchers, archive lookup or the CI matrix change              |
| Scope, acceptance and sequence      | [Full plan](FULL_PLAN.md)                                             | A milestone or product decision changes                                        |
| Orchestra 2.0 custom orchestrations | [2.0 plan](ORCHESTRA_2_PLAN.md)                                       | A 2.0 requirement, phase or design decision changes                            |
| Phase 0 spike on T3 Code 0.1.16     | [Spike checklist](PHASE_0_SPIKE.md)                                   | A spike result is recorded or a probe file changes                             |
| Domain boundaries                   | [Clean Architecture](ARCHITECTURE.md)                                 | A dependency or execution owner changes                                        |
| Template rules and evidence         | [Full Team](FULL_TEAM.md)                                             | A role, route, limit or report changes                                         |
| Role library                        | [Agents, prompts and skills](../templates/full-team/README.md)        | Role instructions or skill bindings change                                     |
| Contributor tools                   | [Developer setup](DEVELOPMENT.md)                                     | A command, skill or toolchain changes                                          |
| Automated PR reviews                | [Diagnosis, triage and setup](PR_REVIEW.md)                           | A review skill, provider setting or validation gate changes                    |
| Documentation                       | [Writing and indexing](DOCUMENTATION.md)                              | A record or review convention changes                                          |
| Release decision                    | [Windows pilot qualification](RELEASE_QUALIFICATION.md)               | A candidate, host build or acceptance result changes                           |
| Current work                        | [Handoff](HANDOFF.md)                                                 | A task pauses, finishes or changes hands                                       |
| Development principles              | [Constitution](../.specify/memory/constitution.md)                    | A governing principle changes                                                  |
| Spec discovery                      | [Spec register](../specs/README.md)                                   | A branch adds or updates a spec                                                |

Use the spec register on the relevant branch for its requirements, plan, tasks and evidence. Pending work is visible in [open PRs](https://github.com/moudy99/Orchestra/pulls).

Explore [the workflow diagram](assets/full-team.svg) or open [the offline interactive walkthrough](full-team.html) locally. [Spec 004](../specs/004-workflow-guide/spec.md) records the browser checks.

See [the main branch merge requirements](PR_REVIEW.md#merge-requirements) and [spec 006](../specs/006-review-gate/spec.md) for reviewer decisions and automatic writes.
