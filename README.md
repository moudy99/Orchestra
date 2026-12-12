<div align="center">

# Orchestra

**A full engineering team inside your coding agent. Starting with T3 Code.**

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

```mermaid
flowchart TD
  A([Feature request]) --> B[Requirements Analyst]
  B --> C{You confirm the scope?}
  C -- Revise --> B
  C -- Approve --> D[Planner]
  D --> E[Implementer · new commit]
  E --> F[Code Reviewer]
  F --> G{Staff Engineer · any score above 5?}
  G -- Accepted findings --> D
  G -- Review passed --> P[Run testers on the same commit]
  P --> T1[Functional]
  P --> T2[UI and UX]
  P --> T3[Regression]
  T1 --> J[Collect all required reports]
  T2 --> J
  T3 --> J
  J --> H{Staff Engineer · any valid bugs?}
  H -- Yes --> D
  H -- No --> R[Final Reporter]
  R --> Z([Complete])
  classDef human fill:#e0e7ff,stroke:#6366f1,color:#1e1b4b
  classDef gate fill:#fef3c7,stroke:#d97706,color:#78350f
  classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
  class C human
  class G,H gate
  class Z done
```

**Nine roles. Two review gates. One approved scope.** The staff engineer handles review scoring and bug validation. Every correction returns through planning, implementation and review.

| Specialist | Responsibility | Handoff |
| --- | --- | --- |
| [Requirements Analyst](templates/full-team/agents/analyst/AGENT.md) | Ask questions until the user confirms testable criteria | `requirements.md` |
| [Planner](templates/full-team/agents/planner/AGENT.md) | Map scope or accepted issues to changes and tests | `plan.md` |
| [Implementer](templates/full-team/agents/implementer/AGENT.md) | Apply the plan and identify the new commit | `implementation.md` |
| [Code Reviewer](templates/full-team/agents/reviewer/AGENT.md) | Inspect the diff and recheck previous findings | `review.md` |
| [Staff Engineer](templates/full-team/agents/staff/AGENT.md) | Score comments and validate defects independently | `evaluation.md` per round |
| [Functional Tester](templates/full-team/agents/functional/AGENT.md) | Check business rules and negative cases | `functional.md` |
| [UI and UX Tester](templates/full-team/agents/ux/AGENT.md) | Check interactions, keyboard access and recovery | `ui.md` |
| [Regression Tester](templates/full-team/agents/regression/AGENT.md) | Compare behavior against a baseline | `regression.md` |
| [Final Reporter](templates/full-team/agents/reporter/AGENT.md) | Connect each requirement to evidence and remaining risks | `final-report.md` |

### What happens when something fails?

Imagine you request **“Let me save an unfinished workflow and resume it tomorrow.”**

1. The analyst asks whether drafts belong to a project or a user. You approve the clarified scope.
2. On commit **a**, the reviewer finds a rename that overwrites another draft. Staff scores it **8/10**. The planner receives the finding.
3. On commit **b**, the remaining comment scores **5/10**. Testing begins. The UI tester finds a refresh bug. Staff validates it and sends it back for a fix.
4. Commit **c** goes through review and all three testers again. Staff rejects an unsupported report. The final report links evidence for the latest revision.

This illustrates the path in the [synthetic demo](scripts/example.ts). It does not modify files or generate real reviews.

**Loops are bounded.** Defaults allow three review correction rounds, three bug-fix rounds, five total corrections and two fixes per issue. Missing evidence, an outdated commit or an exhausted budget stops progress for intervention.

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
| Understand the defaults | [Full Team guide](docs/FULL_TEAM.md) |
| Find a decision or task | [Documentation index](docs/README.md) |
| Understand the code | [Clean Architecture](docs/ARCHITECTURE.md) |
| Work with Codex or Claude Code | [Setup](docs/DEVELOPMENT.md) · [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |
| Pick up a task | [Handoff](docs/HANDOFF.md) · [Open PRs](https://github.com/moudy99/Orchestra/pulls) · [OpenCode reviews](docs/PR_REVIEW.md) |

## License

[MIT](LICENSE). GitHub Spec Kit tooling retains its [own MIT notice](third_party/spec-kit/LICENSE). Orchestra is an independent project unaffiliated with T3 Tools.
