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

## Quick start

1. Make sure you have Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) (opened at least once) and Git for Windows.
2. Run the installer. The first install sets up the Orchestra button in about a minute: it copies most files from your T3 Code and downloads about 6 MB, checking every file. If no ready-made button matches your T3 Code version, it builds one on your machine instead, which takes about ten minutes with a progress line:

   ```sh
   npx @moudy99/orchestra@latest
   ```

3. In T3 Code press **Alt** to show the menu bar, open **View → Use Custom Frontend**, paste the folder the installer printed and pick **Trust and Use**.
4. If the installer added Git to your PATH, restart T3 Code.

Then [run your first change](docs/GUIDE.md#run-your-first-change). To create or change a team, **Open Orchestra → How to add** shows you how, with an example.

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
