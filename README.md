<div align="center">

<img src="docs/assets/orchestra-logo.svg" alt="Orchestra logo" width="220">

# Orchestra

**A whole AI dev team for one change, right inside T3 Code.**

[![Validation](https://github.com/moudy99/Orchestra/actions/workflows/check.yml/badge.svg)](https://github.com/moudy99/Orchestra/actions/workflows/check.yml)
[![npm](https://img.shields.io/npm/v/@moudy99/orchestra)](https://www.npmjs.com/package/@moudy99/orchestra)
[![npm downloads](https://img.shields.io/npm/dm/@moudy99/orchestra)](https://www.npmjs.com/package/@moudy99/orchestra)
[![License: MIT](https://img.shields.io/badge/license-MIT-2563eb)](LICENSE)

<img src="docs/assets/orchestra-intro.gif" alt="The Orchestra logo folds into Claude at the centre of its staff; arms from Claude become GLM as planner, Codex as coder, DeepSeek as reviewer and Gemini as tester, and Claude collects their results as notes on the staff" width="100%">

</div>

You describe a change once. An analyst asks you about anything unclear, then a planner, a coder, reviewers and testers take turns on it, each one handing the work to the next and sending it back when something needs fixing. Every agent is a T3 Code subagent running on the model you choose.

<p align="center"><a href="docs/GUIDE.md"><img src="docs/assets/guide-button.svg" alt="Setup and how to use: install steps, a 46-second video tour and screenshots" width="440"></a></p>

## Quick guide

<details open>
<summary><b>1. Install Orchestra</b></summary>

<br>

1. Make sure you have Windows x64 or macOS (Apple Silicon or Intel), Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) (opened at least once) and Git.
2. Run the installer:

   ```sh
   npx @moudy99/orchestra@latest
   ```

   **From this macOS fork's checkout**, run `npm ci --ignore-scripts`, `npm run package`, `node .run/npm/cli.cjs install --yes`, and `node .run/npm/cli.cjs build-interface --yes`. The button folder on macOS is `~/Library/Application Support/Orchestra/interface/<version>` (for example `~/Library/Application Support/Orchestra/interface/0.1.16`).

   The first install sets up the button in about a minute: it copies most files from your T3 Code and downloads about 6 MB, checking every file. If no ready-made button matches your T3 Code version, it builds one on your machine instead, which takes about ten minutes with a progress line.

3. When the installer finishes, copy the folder it prints under **Next steps**, item 2, marked below. On Windows it is `C:\Users\<you>\AppData\Local\Orchestra\interface\` followed by your T3 Code version, such as `0.1.17`; on macOS it is `~/Library/Application Support/Orchestra/interface/<version>`. If it says T3 Code already selects the Orchestra button instead, skip the next step.

   <img src="docs/assets/guide-install.png" alt="The end of the installer's output: under Next steps, item 2, the Orchestra button's folder C:\Users\<you>\AppData\Local\Orchestra\interface\0.1.17 is marked" width="100%">

4. In T3 Code open **View → Use Custom Frontend** from the menu bar (on Windows press **Alt** first to show the menu bar). Paste the folder into **Development server URL or build folder** and pick **Trust and Use**.

   <img src="docs/assets/guide-custom-frontend.png" alt="T3 Code's Custom frontend window with the Orchestra folder pasted into Development server URL or build folder" width="420">

5. If the installer added Git to your PATH, restart T3 Code.

The Orchestra button now sits in the composer, next to the model picker.

</details>

<details>
<summary><b>2. Run a change with a team</b></summary>

<br>

1. Write your task in the composer, like any other message.
2. Click the **Orchestra** button and switch it on. Dev Squad is picked by default. Full Team is in the same list.
3. Click a model next to an agent to change its model or effort. The composer's model leads the run.
4. Send it. In a Git repo the team works on an `orchestra/…` branch and is told never to push, so commit or stash your own changes first.
5. Answer when asked. Dev Squad asks you to approve the plan before anyone changes code.
6. Read the final report: the branch, the changed files, each acceptance criterion and the checks that ran.
7. Look back any time under **Open Orchestra → Runs**, with each agent's task, result and time.

</details>

<details>
<summary><b>3. Create or edit a team</b></summary>

<br>

1. Open a new thread and type `/add-orch` with a short description of the team: each agent's name, role and model, what it may do, and the route the work takes.
2. Answer the designer's questions. It shows you the whole plan before saving.
3. Choose **Save**. The team appears under **Open Orchestra → Definitions** and in the composer's Orchestra menu.
4. To change a team you made, type `/edit-orch` with the team's id, such as `/edit-orch bug-squad` (or `/edit-orch` alone to pick from a list), then say what to change: an agent's model, prompt or skills, or the route and its loops.
5. To tweak any team without the designer, open it under **Definitions**: change an agent's model, rename an agent with the pencil, or click **Use as default**.

Need an example? **Open Orchestra → How to add** has one you can copy and edit.

</details>

For screenshots and the video tour, see [Setup and how to use](docs/GUIDE.md).

## Teams included

- **Dev Squad** (default) has three agents for everyday changes. Walter White (Planner) reads the code once, asks only what he needs, and writes one plan for you to approve. Jesse Pinkman (Implementer) starts building it straight away. Gus Fring (Code Reviewer) checks the result against the saved plan and can send it back to Jesse once.
- **Full Team** has nine agents, with a separate analyst, staff scoring and three testers, for bigger changes.

Choose either one in the Orchestra menu.

## Commands

| Command                                  | Does                                      |
| ---------------------------------------- | ----------------------------------------- |
| `npx @moudy99/orchestra@latest`          | Install or upgrade (keeps your data)      |
| `npx @moudy99/orchestra status`          | Show what is installed                    |
| `npx @moudy99/orchestra doctor`          | Check this machine, change nothing        |
| `npx @moudy99/orchestra build-interface` | Rebuild the Orchestra button              |
| `npx @moudy99/orchestra uninstall`       | Remove Orchestra, keep your request files |

From this checkout, `node .run/npm/cli.cjs <command>` runs the same commands: `install`, `status`, `doctor`, `build-interface`, and `uninstall`.

## Good to know

- **T3 updates** usually need no action. Orchestra keeps your selected button and checks for the thread commands it needs. Run `npx @moudy99/orchestra doctor` if something stops working. A breaking change to T3's interfaces can still require an Orchestra update.
- Agents run on your own provider accounts. A Dev Squad run makes four agent calls (one more when Gus sends work back), and a Full Team run makes at least eight.
- A Git repo needs at least one commit before a run.
- In a Git repo the team works on an `orchestra/…` branch and is told never to push. Commit or stash your own changes first.
- Send another message in the same thread with Orchestra on to continue after T3's Stop button. Explicitly cancelling Orchestra ends that run.

## Learn more

[Setup and how to use](docs/GUIDE.md) · [Full Team](docs/FULL_TEAM.md) · [Documentation](docs/README.md) · [Architecture](docs/ARCHITECTURE.md) · [Contribute](CONTRIBUTING.md) · [Roadmap](docs/FULL_PLAN.md)

To try it without T3 Code: `npm ci --ignore-scripts && npm run demo`.

## License

[MIT](LICENSE). Spec Kit tooling keeps [its own MIT notice](third_party/spec-kit/LICENSE). Orchestra is an independent project, not affiliated with, endorsed by or maintained by T3 Tools, Inc.
