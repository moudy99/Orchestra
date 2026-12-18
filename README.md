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

<p align="center"><a href="docs/GUIDE.md"><img src="https://img.shields.io/badge/Setup%20and%20how%20to%20use-open%20the%20guide-7c3aed?style=for-the-badge" alt="Setup and how to use: open the guide"></a><br>Install steps, a 70-second video tour and screenshots of a full run.</p>

## Quick start

Needs Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 (open it once first) and Git for Windows.

```sh
npx @moudy99/orchestra@latest
```

Then [finish setup in T3 Code](docs/GUIDE.md#set-it-up) and [run your first change](docs/GUIDE.md#run-your-first-change). To create or change a team, **Open Orchestra → How to add** shows you how, with an example.

## Commands

| Command                                  | Does                                      |
| ---------------------------------------- | ----------------------------------------- |
| `npx @moudy99/orchestra@latest`          | Install or upgrade (keeps your data)      |
| `npx @moudy99/orchestra status`          | Show what is installed                    |
| `npx @moudy99/orchestra doctor`          | Check this machine, change nothing        |
| `npx @moudy99/orchestra build-interface` | Rebuild the Orchestra button              |
| `npx @moudy99/orchestra uninstall`       | Remove Orchestra, keep your request files |

## Good to know

- It works with T3 Code 0.1.16 only. A T3 Code update needs a new Orchestra release.
- Agents run on your own provider accounts, and a Full Team run starts at least eight of them.
- A Git repo needs at least one commit before a run.
- In a Git repo the team works on an `orchestra/…` branch and is told never to push. Commit or stash your own changes first.
- A stopped run can't be resumed.

## Learn more

[Setup and how to use](docs/GUIDE.md) · [Full Team](docs/FULL_TEAM.md) · [Documentation](docs/README.md) · [Architecture](docs/ARCHITECTURE.md) · [Contribute](CONTRIBUTING.md) · [Roadmap](docs/FULL_PLAN.md)

To try it without T3 Code: `npm ci --ignore-scripts && npm run demo`.

## License

[MIT](LICENSE). Spec Kit tooling keeps [its own MIT notice](third_party/spec-kit/LICENSE). Orchestra is an independent project, not affiliated with, endorsed by or maintained by T3 Tools, Inc.
