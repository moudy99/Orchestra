<div align="center">

# Orchestra

**Full engineering team orchestration inside your coding agent.**

Starting with **T3 Code** · Plan, implement, review and test as one team.

[![Validation](https://github.com/moudy99/Orchestra/actions/workflows/check.yml/badge.svg)](https://github.com/moudy99/Orchestra/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2563eb)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node.js-24.12%2B-368348)](package.json)

[Full Team](#the-full-team-workflow) · [Install on Windows](#install-on-windows-pilot) · [Try the demo](#run-it-locally) · [Documentation](docs/README.md) · [Roadmap](docs/FULL_PLAN.md) · [Contribute](CONTRIBUTING.md)

</div>

Describe a feature once. A requirements analyst asks the missing questions. You approve the scope. A planner turns it into tasks. An implementer writes the code. A reviewer, a staff engineer and independent testers check the result before you get a final report.

Orchestra is designed to coordinate that team **inside the coding application you already use**. Each specialist can have a name, instructions, skills, a primary model and backup models. Each handoff includes evidence the next agent can inspect.

> **Windows pilot** · Orchestra runs the Full Team on real projects inside T3 Code 0.1.16 through T3's Labs workflows. Install it with `npx @moudy99/orchestra@latest` once 1.1.0 is on npm. Until then use the 1.0.0 executable on [Releases](https://github.com/moudy99/Orchestra/releases). It supports only that T3 Code version. The team designer, history views and other hosts are still planned. See [Install on Windows](#install-on-windows-pilot). The simulator below still runs without T3 or a model subscription.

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

## Install on Windows (pilot)

Orchestra needs Windows x64, Node.js 24.12 or newer, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 opened at least once, and Git in the project you want to change.

1. Run `npx @moudy99/orchestra@latest`. It checks your machine, copies its files to `%LOCALAPPDATA%\Orchestra` and adds one workflow file to T3 Code's workflows folder. It then adds the Orchestra button: it downloads T3 Code's public source for your version and builds the interface on your machine, which needs Git and takes about ten minutes. Choose **Workflow only** or add `--no-interface` to skip the button, and run `npx @moudy99/orchestra build-interface` to add it later. The installer never edits T3 Code settings. `npx @moudy99/orchestra doctor` checks your machine without changing anything.
2. Running the same command again installs a newer release over the older one. Release 1.0.0 was a Windows executable on [Releases](https://github.com/moudy99/Orchestra/releases). Installing from npm replaces it.
3. In T3 Code turn on **Settings → Labs → Workflows**.
4. For the button choose **View → Use Custom Frontend** in T3 Code, paste the folder the installer printed and choose **Trust and Use**. Only you can make that choice. **View → Restore Bundled Frontend** switches back. Run `npx @moudy99/orchestra build-interface` again after a T3 Code update that a new Orchestra release supports.

### Use it

Press **Orchestra** in the composer and type your request. Without the button, start your message with the line the installer printed. The agent in that thread acts as the analyst: it asks what is unclear, writes numbered requirements and starts the run. T3 Code then shows the requirements and asks you to approve, revise or stop. While the analyst still has open questions you answer them with revise first. Nothing is planned or changed before you approve, and Orchestra accepts the approval only from the T3 Code app.

After approval a planner, an implementer, a reviewer, a staff engineer, three testers and a reporter work in their own threads. The implementer commits on a branch named `orchestra/` plus the start of the run id and never pushes. T3 Code's workflow view shows progress, and `t3 workflow show <run id>` prints it. The run asks you again when bug evidence is unclear or a step needs a retry.

By default the team works in the project folder, which switches it to the run branch. Ask for a separate worktree from a branch when you want your folder left alone.

### Remove it

Run `npx @moudy99/orchestra uninstall`. It removes only files it wrote and keeps your request files. Add `--remove-data` to delete those too, and `--stop-runs` to cancel runs that are still active. `npx @moudy99/orchestra status` shows what is installed.

### Limits of the pilot

- Only T3 Code 0.1.16 is supported. The installer refuses other versions, and a T3 Code update needs a new Orchestra release.
- Any agent on your machine can use the `t3` command line, including the command that answers a workflow question. Orchestra counts an approval, a ruling on bug evidence and a retry only when they come from the T3 Code app, but such a command can still send revise or stop.
- T3 Code 0.1.16 has no read-only mode for an agent. The analyst, planner, reviewer, staff engineer and reporter are told not to change files and run in your project's default mode.
- A second model is tried for a read-only role when T3 Code's failure text names a quota or rate limit. T3 Code restarts an agent once by itself when its provider process dies.
- The `build` and `interface` folders inside the Orchestra folder are generated. The installer replaces them and uninstall removes them as a whole.
- Each run uses your own provider accounts and models. A Full Team run starts at least seven agent threads.
- Orchestra is an independent project. It is not affiliated with, endorsed by or maintained by T3 Tools, Inc. It publishes no copy of the T3 Code interface.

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

The demo ends with `completed | Review fixes 1 | Bug fixes 1`. Checks cover formatting, lint rules for readable code, type safety, workflow behavior, dependency boundaries, documentation and skill consistency.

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
