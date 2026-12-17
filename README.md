<div align="center">

# Orchestra

**Full engineering team orchestration inside your coding agent.**

Starting with **T3 Code** · Plan, implement, review and test as one team.

[![Validation](https://github.com/moudy99/Orchestra/actions/workflows/check.yml/badge.svg)](https://github.com/moudy99/Orchestra/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2563eb)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node.js-24.12%2B-368348)](package.json)

[Full Team](#the-full-team-workflow) · [Install on Windows](#install-on-windows-pilot) · [Try the demo](#run-it-locally) · [Documentation](docs/README.md) · [Roadmap](docs/FULL_PLAN.md) · [Contribute](CONTRIBUTING.md)

</div>

Describe a feature once. A requirements analyst asks the missing questions. You settle the scope. A planner turns it into tasks. An implementer writes the code. A reviewer, a staff engineer and independent testers check the result before you get a final report.

Orchestra is designed to coordinate that team **inside the coding application you already use**. Each specialist can have a name, instructions, skills, a primary model and backup models. Each handoff includes evidence the next agent can inspect.

> **Orchestra 3.0 · Windows** · Orchestra runs the Full Team, and any orchestration you design in chat, on real projects inside T3 Code 0.1.16. Since 3.0 the run lives in your thread: the thread conducts it and every agent is a T3 Code subagent on its own model. Install it with `npx @moudy99/orchestra@latest`. It supports only that T3 Code version. Other hosts are still planned. See [Install on Windows](#install-on-windows-pilot). The simulator below still runs without T3 or a model subscription.

## The Full Team workflow

[Agent library](templates/full-team/README.md) · [Editable workflow](templates/full-team/workflow.json) · [Portable JSON](templates/full-team.json) · [Handoff rules](docs/FULL_TEAM.md)

[![Full Team workflow from requirements to final report, with feedback routes to planning for review findings above 5 and valid bugs](docs/assets/full-team.svg)](docs/assets/full-team.svg)

**[Download the interactive walkthrough](https://github.com/moudy99/Orchestra/raw/refs/heads/main/docs/full-team.html)** · Open the downloaded HTML in your browser. Move the score from 5 to 6, toggle a bug or pause at user approval. The example runs offline.

**Explore the nine specialists.** Expand a stage to see the handoffs, prompts and skills.

<details>
<summary><strong>1 · Clarify the request and settle the scope</strong></summary>

The analyst asks what is open and you answer. In a 3.0 run a draft with nothing open goes on without an approval. The walkthrough above and the demo below show the 1.x route, which pauses for your approval.

| Specialist                                                          | Handoff           | Instructions                                                                                                        |
| ------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Requirements Analyst](templates/full-team/agents/analyst/AGENT.md) | `requirements.md` | [System prompt](templates/full-team/agents/analyst/SYSTEM.md) · [Skills](templates/full-team/agents/analyst/skills) |

</details>

<details>
<summary><strong>2 · Plan, implement and review</strong></summary>

Staff scores every finding. A score of 5 passes as advisory. A score of 6 returns the finding to the planner.

| Specialist                                                     | Handoff             | Instructions                                                                                                                |
| -------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Planner](templates/full-team/agents/planner/AGENT.md)         | `plan.md`           | [System prompt](templates/full-team/agents/planner/SYSTEM.md) · [Skills](templates/full-team/agents/planner/skills)         |
| [Implementer](templates/full-team/agents/implementer/AGENT.md) | `implementation.md` | [System prompt](templates/full-team/agents/implementer/SYSTEM.md) · [Skills](templates/full-team/agents/implementer/skills) |
| [Code Reviewer](templates/full-team/agents/reviewer/AGENT.md)  | `review.md`         | [System prompt](templates/full-team/agents/reviewer/SYSTEM.md) · [Skills](templates/full-team/agents/reviewer/skills)       |
| [Staff Engineer](templates/full-team/agents/staff/AGENT.md)    | `evaluation.md`     | [System prompt](templates/full-team/agents/staff/SYSTEM.md) · [Skills](templates/full-team/agents/staff/skills)             |

</details>

<details>
<summary><strong>3 · Test the same commit in parallel</strong></summary>

Staff checks all three reports. Any valid defect returns through planning, implementation and review. An incomplete test cannot be counted as a pass.

| Specialist                                                          | Handoff         | Instructions                                                                                                              |
| ------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Functional Tester](templates/full-team/agents/functional/AGENT.md) | `functional.md` | [System prompt](templates/full-team/agents/functional/SYSTEM.md) · [Skills](templates/full-team/agents/functional/skills) |
| [UI and UX Tester](templates/full-team/agents/ux/AGENT.md)          | `ui.md`         | [System prompt](templates/full-team/agents/ux/SYSTEM.md) · [Skills](templates/full-team/agents/ux/skills)                 |
| [Regression Tester](templates/full-team/agents/regression/AGENT.md) | `regression.md` | [System prompt](templates/full-team/agents/regression/SYSTEM.md) · [Skills](templates/full-team/agents/regression/skills) |

</details>

<details>
<summary><strong>4 · Deliver the final report</strong></summary>

The report ties each approved criterion to evidence on the latest commit and explains residual risks.

| Specialist                                                     | Handoff           | Instructions                                                                                                          |
| -------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------- |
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

Orchestra needs Windows x64, Node.js 24.12 or newer, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 opened at least once, and Git for building the Orchestra button. The project you want to change can be a Git repository or a plain folder.

1. Run `npx @moudy99/orchestra@latest`. It checks your machine, copies its files to `%LOCALAPPDATA%\Orchestra` and seeds the orchestration library with the Full Team. It adds one workflow file to T3 Code's workflows folder, the 1.x `orchestra-full-team`, which is the way to run without the button. It then adds the Orchestra button: it downloads T3 Code's public source for your version and builds the interface on your machine, which needs Git and takes about ten minutes. Choose **Workflow only** or add `--no-interface` to skip the button, and run `npx @moudy99/orchestra build-interface` to add it later. The installer never edits T3 Code settings. `npx @moudy99/orchestra doctor` checks your machine without changing anything.
2. Running the same command again installs a newer release over the older one. An upgrade keeps your orchestrations and your request files. Installing 3.0 over 2.0 removes the 2.0 `orchestra` and `orchestra-save` workflows, so let their runs finish and answer an open Save question first: the installer refuses while T3 Code reports an Orchestra workflow run as running, waiting or paused. That includes a 1.x run. Release 1.0.0 was a Windows executable on [Releases](https://github.com/moudy99/Orchestra/releases). Installing from npm replaces it.
3. For the button choose **View → Use Custom Frontend** in T3 Code, paste the folder the installer printed and choose **Trust and Use**. Only you can make that choice. **View → Restore Bundled Frontend** switches back. After an upgrade reload T3 Code (Ctrl+R). Run `npx @moudy99/orchestra build-interface` again after a T3 Code update that a new Orchestra release supports.
4. Only the 1.x workflow needs **Settings → Labs → Workflows** turned on in T3 Code. Uninstall asks T3 Code for its workflow runs, so it may need it too. A run and the designer do not.

### Use it

Turn on the **Orchestra** switch in the composer, pick an orchestration (the Full Team is the default) and send your request. Your message becomes an Orchestra call, and the agent of that thread conducts the run. It starts each agent as a T3 Code subagent on that agent's model and hands every result to an Orchestra command, which decides the next step. The route, the correction limits and the Git checks are enforced by that command, not by the model that conducts.

The run lives in the thread, and T3 Code shows the agents, their questions and their approvals itself. The first agent reads your request and writes numbered requirements. When something is open, the thread asks you those questions directly with T3 Code's question card. When nothing is open, the run goes on without asking. Later the run asks you in two cases: retry or stop when a step fails, and a ruling when the evidence for a bug cannot be settled.

In a Git repository a writer commits on a branch named `orchestra/` plus twelve characters derived from the run's ticket, and is told never to push. The final message and the run's details name the branch. A 3.0 run always works in the project folder: it switches the folder to the run branch and leaves it there, and the next run starts from that commit. Commit or stash your own changes first, because the writer changes nothing while tracked files hold changes it did not make. In a folder that is not under Git the team changes the files directly, with no branch and no commit.

With Orchestra on, a message you send after a run has finished starts the next run in the same thread. While a run is in progress your messages go to the thread's agent, and Orchestra takes your input only as answers to its questions. Turn the switch off to talk to the thread's agent again.

The button opens the Orchestra menu in the middle of the screen. In the thread, each agent the run starts gets a divider with the Orchestra logo and the agent's name. It shows the thread's run, the route of the chosen orchestration with the state of each step, and the team with a model and an effort you can pick for each agent. The switch is at the bottom left, and choosing an orchestration turns Orchestra on. The thread itself conducts on the model already chosen in the composer, whichever it is, so that model must be able to run commands. Agents such as GLM run commands with `sh`, which Git for Windows installs in its `bin` folder but does not put on PATH. The installer finds that folder and, after asking, adds it to your user PATH; restart T3 Code afterwards. Uninstall removes it again if Orchestra added it. A model that still cannot run commands says so instead of answering. When Orchestra is on, the button has a ring in the logo's colours (rose, amber, green, violet) that flows slowly around it and a semibold label. When it is off, the button's logo is grey and it reads "Orchestra (off)". Orchestration names are 1 to 50 characters.

When you stop the thread with T3 Code's Stop button, Orchestra ends the run once the thread has had no turn, subagent or background task for 20 seconds while the thread is open. The run and any agent it showed as working are marked stopped, and the menu unlocks. A stopped run cannot be resumed. `orchestra-run stop <ticket>` does the same from a terminal.

**Open Orchestra** in the menu opens the Orchestra window:

- **Runs** lists the 50 newest runs grouped by orchestration. A run's details show each agent in order with its model, when it started, how long it took and what it returned, the questions you were asked and the final report. Runs made by 2.0 stay in T3 Code's own Workflows page.
- **Definitions** shows each orchestration as a flowchart with its loops and limits. Rename an agent (for example "Alex (Staff Engineer)"), change its model or reset it to the predefined one, and choose the default orchestration. **Delete** removes an orchestration you made from the menu and this page after you confirm. The library keeps it, and `orchestra-lib restore <id>` brings it back. A model picked in a thread's menu applies to that thread only.
- **How to add** walks through designing a new orchestration in two tabs, Create one and Change one. It shows a prompt for a team of 4, each agent with its name, role, model and what it may do, the orchestration it makes as the menu shows it, and an `/edit-orch` prompt that changes a model, a role, a system prompt and a skill.

The switch, the menu, the window and the designer are part of the Orchestra button, so they need the custom frontend. Agent names, the models chosen in Definitions and the default orchestration are kept by that frontend on this device. Without the button, start your message with the line the installer printed: it runs the 1.x Full Team workflow.

### Design your own orchestration

Type `/` in the composer and pick `/add-orch` or `/edit-orch`.

- `/add-orch` alone starts a guided design: the agent leads you one step at a time. You can also describe the team at once, for example `/add-orch A coder and a reviewer. The coder uses GPT, the reviewer uses Opus. Send the change back when the review scores above 5, at most 3 times.`
- `/edit-orch` alone lists the orchestrations you can change and asks which one. `/edit-orch <id>` names it directly. An edit can change an agent's name and role, its model, what it may do, its system prompt and its skills, and the route with its loops. It keeps the orchestration's id and name. The built-in Full Team cannot be edited, but a design can start from it.

The agent checks the design with Orchestra's own compiler, shows you the plan and asks you in the thread, with T3 Code's question card, whether to save it. Nothing is saved until you choose Save. A designer command turns the Orchestra switch off in that thread, so your replies reach the designer. Turn it on again to start a run there.

### Remove it

Run `npx @moudy99/orchestra uninstall`. It removes only files it wrote and keeps your request files. Add `--remove-data` to delete those too. Your orchestrations and the records of your runs stay in the `data` folder either way. Add `--stop-runs` to cancel workflow runs that are still active. `npx @moudy99/orchestra status` shows what is installed. To go back to 2.0.2, uninstall first and then run `npx @moudy99/orchestra@2.0.2`.

### Limits

- Only T3 Code 0.1.16 is supported. The installer refuses other versions, and a T3 Code update needs a new Orchestra release.
- 3.0.0 is the first release in which the thread conducts the run. It passes the offline tests and the T3 Code type check, and runs of a small orchestration (five agent steps on three models) were observed live in a Git repository and in a plain folder, each conducted by a Claude thread. Not observed yet: a Full Team run on 3.0, Codex as the conducting thread or as an agent, a second run completed in one thread, and the designer commands used with nothing after them. If a run misbehaves, report it on GitHub.
- At a question you can choose stop. Between questions a run has no stop command yet, so a run you interrupted by stopping the thread's agent keeps its thread busy, and that thread starts no further run. Use a new thread.
- A backup model is not tried in a 3.0 run yet: a failed agent pauses the run and asks retry or stop.
- A run stops when the time limit of its orchestration is reached: 240 minutes for the Full Team.
- The interface learns that a run finished within 2 seconds. A message sent sooner than that is sent as a plain message.
- The thread's agent passes your answers to Orchestra. Orchestra checks every agent's result itself: the subagent, its model and, in a Git repository, its commit. It cannot check that an answer came from you. The same holds for saving an orchestration: the designer saves when you choose Save in the thread.
- T3 Code 0.1.16 has no read-only mode for an agent. Agents follow the thread's mode, and the run pauses when the folder changed while a read-only agent ran, whoever changed it. Testers are not checked. That check compares Git states, so it sees nothing in a folder without Git, where nothing proves either that the writer changed a file.
- A Git repository with no commit yet stops the run. Make a first commit, or use a folder outside Git. A plain folder inside another repository runs as that repository. The 1.x workflow still needs a Git repository with a commit.
- The files the Orchestra window reads hold what agents returned, your answers and the final reports. T3 Code serves them with the interface, so whoever can open the interface can read them.
- The `build` and `interface` folders inside the Orchestra folder are generated. The installer replaces them and uninstall removes them as a whole.
- Each run uses your own provider accounts and models. A Full Team run starts at least eight agents. An agent whose provider is not signed in or licensed fails, and the run asks you to retry or stop.
- Orchestra is an independent project. It is not affiliated with, endorsed by or maintained by T3 Tools, Inc. It publishes no copy of the T3 Code interface.

## Next

Planned next: a way to stop a run that was interrupted, and removing the 1.x `orchestra-full-team` workflow once no run of it is left. T3 Code is the first host. Host code stays outside the workflow rules so future integrations can use their own native interfaces.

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

| Goal                           | Start here                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Understand the defaults        | [Full Team guide](docs/FULL_TEAM.md)                                                                                        |
| Find a decision or task        | [Documentation index](docs/README.md)                                                                                       |
| Understand the code            | [Clean Architecture](docs/ARCHITECTURE.md)                                                                                  |
| Work with Codex or Claude Code | [Setup](docs/DEVELOPMENT.md) · [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md)                                              |
| Pick up a task                 | [Handoff](docs/HANDOFF.md) · [Open PRs](https://github.com/moudy99/Orchestra/pulls) · [OpenCode reviews](docs/PR_REVIEW.md) |

## License

[MIT](LICENSE). GitHub Spec Kit tooling retains its [own MIT notice](third_party/spec-kit/LICENSE). Orchestra is an independent project unaffiliated with T3 Tools.
