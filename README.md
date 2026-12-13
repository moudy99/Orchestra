<div align="center">

# Orchestra

**Full engineering team orchestration inside your coding agent.**

Starting with **T3 Code** · Plan, implement, review and test as one team.

[![Validation](https://github.com/moudy99/Orchestra/actions/workflows/check.yml/badge.svg)](https://github.com/moudy99/Orchestra/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2563eb)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node.js-24.12%2B-368348)](package.json)

[Full Team](#the-full-team-workflow) · [Try the demo](#run-it-locally) · [Documentation](docs/README.md) · [Roadmap](docs/FULL_PLAN.md) · [Contribute](CONTRIBUTING.md)

</div>

Describe a feature once. A requirements analyst asks the missing questions. You approve the scope. A planner turns it into tasks. An implementer writes the code. A reviewer, a staff engineer and independent testers check the result before you get a final report.

Orchestra is designed to coordinate that team **inside the coding application you already use**. Each specialist can have a name, instructions, skills, a primary model and backup models. Each handoff includes evidence the next agent can inspect.

> **Developer preview** · The Full Team template, TypeScript simulator and automated checks run locally today. The T3 button, workflow editor, live agents and Windows installer are planned. Automatic integration with the original composer still needs a supported extension point. Try the workflow without T3 or a model subscription.

## The Full Team workflow

[Agent library](templates/full-team/README.md) · [Editable workflow](templates/full-team/workflow.json) · [Portable JSON](templates/full-team.json) · [Handoff rules](docs/FULL_TEAM.md)

[![Full Team workflow from requirements to final report, with feedback routes to planning for review findings above 5 and valid bugs](docs/assets/full-team.svg)](docs/assets/full-team.svg)

**[Download the interactive walkthrough](https://github.com/moudy99/Orchestra/raw/refs/heads/main/docs/full-team.html)** · Open the downloaded HTML in your browser. Move the score from 5 to 6, toggle a bug or pause at user approval. The example runs offline.

**Explore the nine specialists.** Expand a stage to see the handoffs, prompts and skills.

<details>
<summary><strong>1 · Clarify the request and approve the scope</strong></summary>

You decide when the requirements are complete. A revised draft needs fresh confirmation.

| Specialist | Handoff | Instructions |
| --- | --- | --- |
| [Requirements Analyst](templates/full-team/agents/analyst/AGENT.md) | `requirements.md` | [System prompt](templates/full-team/agents/analyst/SYSTEM.md) · [Skills](templates/full-team/agents/analyst/skills) |

</details>

<details>
<summary><strong>2 · Plan, implement and review</strong></summary>

Staff scores every finding. A score of 5 passes as advisory. A score of 6 returns the finding to the planner.

| Specialist | Handoff | Instructions |
| --- | --- | --- |
| [Planner](templates/full-team/agents/planner/AGENT.md) | `plan.md` | [System prompt](templates/full-team/agents/planner/SYSTEM.md) · [Skills](templates/full-team/agents/planner/skills) |
| [Implementer](templates/full-team/agents/implementer/AGENT.md) | `implementation.md` | [System prompt](templates/full-team/agents/implementer/SYSTEM.md) · [Skills](templates/full-team/agents/implementer/skills) |
| [Code Reviewer](templates/full-team/agents/reviewer/AGENT.md) | `review.md` | [System prompt](templates/full-team/agents/reviewer/SYSTEM.md) · [Skills](templates/full-team/agents/reviewer/skills) |
| [Staff Engineer](templates/full-team/agents/staff/AGENT.md) | `evaluation.md` | [System prompt](templates/full-team/agents/staff/SYSTEM.md) · [Skills](templates/full-team/agents/staff/skills) |

</details>

<details>
<summary><strong>3 · Test the same commit in parallel</strong></summary>

Staff checks all three reports. Any valid defect returns through planning, implementation and review. An incomplete test cannot be counted as a pass.

| Specialist | Handoff | Instructions |
| --- | --- | --- |
| [Functional Tester](templates/full-team/agents/functional/AGENT.md) | `functional.md` | [System prompt](templates/full-team/agents/functional/SYSTEM.md) · [Skills](templates/full-team/agents/functional/skills) |
| [UI and UX Tester](templates/full-team/agents/ux/AGENT.md) | `ui.md` | [System prompt](templates/full-team/agents/ux/SYSTEM.md) · [Skills](templates/full-team/agents/ux/skills) |
| [Regression Tester](templates/full-team/agents/regression/AGENT.md) | `regression.md` | [System prompt](templates/full-team/agents/regression/SYSTEM.md) · [Skills](templates/full-team/agents/regression/skills) |

</details>

<details>
<summary><strong>4 · Deliver the final report</strong></summary>

The report ties each approved criterion to evidence on the latest commit and explains residual risks.

| Specialist | Handoff | Instructions |
| --- | --- | --- |
| [Final Reporter](templates/full-team/agents/reporter/AGENT.md) | `final-report.md` | [System prompt](templates/full-team/agents/reporter/SYSTEM.md) · [Skills](templates/full-team/agents/reporter/skills) |

</details>

### What happens when something fails?

Imagine you request **“Let me save an unfinished workflow and resume it tomorrow.”**

1. The analyst asks whether drafts belong to a project or a user. You approve the clarified scope.
2. On commit **a**, the reviewer finds a rename that overwrites another draft. Staff scores it **8/10**. The planner receives the finding.
3. On commit **b**, the remaining comment scores **5/10**. Testing begins. The UI tester finds a refresh bug. Staff validates it and sends it back for a fix.
4. Commit **c** goes through review and all three testers again. Staff rejects an unsupported report. The final report links evidence for the latest revision.

This illustrates the path in the [synthetic demo](scripts/example.ts). It does not modify files or generate real reviews.

**Loops are bounded.** Defaults allow three review correction rounds, three bug-fix rounds, five total corrections and two fixes per issue. Missing evidence, an outdated commit or an exhausted budget stops progress for intervention.

## Implementation queue

[50 local feature drafts](specs/QUEUE.md) · [Start one feature](docs/SPEC_HANDOFF.md) · [First implementation](specs/007-approve-scope/spec.md)

## Planned T3 experience

Keep normal chat available and add **Orchestra** beside the model controls.

```text
  Chat        Workflow        Artifacts        History
  ────
  ✓  Planner         Plan saved
  ✓  Implementer     New revision ready
  ●  Reviewer        Checking the latest changes

  ┌───────────────────────────────────────────────────┐
  │ Describe the feature you want to build…           │
  │ +   Model ▾    Orchestra ▾    Full Team ▾    Send │
  └───────────────────────────────────────────────────┘
```

Choose a saved team or build one visually. Follow activity and model names in **Chat**, watch retries in **Workflow**, open reports in **Artifacts** and revisit runs in **History**. If a provider reaches its limit, Orchestra should try an approved alternative without repeating completed work.

T3 Code is the first target. Host code stays outside the workflow rules so future integrations can use their own native interfaces.

## Run it locally

Install Git and Node.js 24.12 or newer. No provider key is needed.

```sh
git clone https://github.com/moudy99/Orchestra.git
cd Orchestra
npm ci --ignore-scripts
npm run demo
npm run check
```

The demo ends with `completed | Review fixes 1 | Bug fixes 1`. Checks cover formatting, type safety, workflow behavior, dependency boundaries, documentation and skill consistency.

## Explore

| Goal | Start here |
| --- | --- |
| Explore the product and implementation roadmap | [Full product plan](docs/FULL_PLAN.md) · [Architecture](docs/IMPLEMENTATION.md) · [Delivery and acceptance scenarios](docs/DELIVERY.md) |
| Turn the roadmap into a feature | [Spec breakdown](docs/FULL_PLAN.md#specification-backlog) · [Spec Kit walkthrough](docs/implementation/build.md) · [Coding guidelines](docs/implementation/coding.md) |
| Understand the defaults | [Full Team guide](docs/FULL_TEAM.md) |
| Find a decision or task | [Documentation index](docs/README.md) |
| Understand the code | [Clean Architecture](docs/ARCHITECTURE.md) |
| Work with Codex or Claude Code | [Setup](docs/DEVELOPMENT.md) · [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |
| Pick up a task | [Handoff](docs/HANDOFF.md) · [Open PRs](https://github.com/moudy99/Orchestra/pulls) · [OpenCode reviews](docs/PR_REVIEW.md) |

## License

[MIT](LICENSE). GitHub Spec Kit tooling retains its [own MIT notice](third_party/spec-kit/LICENSE). Orchestra is an independent project unaffiliated with T3 Tools.
