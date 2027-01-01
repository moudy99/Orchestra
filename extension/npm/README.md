<div align="center">

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-logo.svg" alt="Orchestra logo" width="220">

# Orchestra for T3 Code

**A whole AI dev team for one change, right inside T3 Code.**

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-intro-small.gif" alt="The Orchestra logo folds into Claude at the centre of its staff; arms from Claude become GLM as planner, Codex as coder, DeepSeek as reviewer and Gemini as tester, and Claude collects their results as notes on the staff" width="100%">

</div>

You describe a change once. An analyst asks you about anything unclear, then a planner, a coder, reviewers and testers take turns on it, each one handing the work to the next and sending it back when something needs fixing. Every agent is a T3 Code subagent running on the model you choose.

<p align="center"><a href="https://github.com/moudy99/Orchestra/blob/main/docs/GUIDE.md"><img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-button.svg" alt="Setup and how to use: install steps, a 46-second video tour and screenshots" width="440"></a></p>

## Quick start

Needs Windows x64 or macOS (arm64/x64), Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) (open it once first) and Git.

```
npx @moudy99/orchestra@latest
```

Then [finish setup in T3 Code](https://github.com/moudy99/Orchestra/blob/main/docs/GUIDE.md#set-it-up) and [run your first change](https://github.com/moudy99/Orchestra/blob/main/docs/GUIDE.md#run-your-first-change). To create or change a team, **Open Orchestra → How to add** shows you how, with an example.

## Teams included

- **Dev Squad** (default) has three agents for everyday changes. Walter White (Planner) reads the code once, asks only what he needs, and writes one plan for you to approve. Jesse Pinkman (Implementer) starts building it straight away. Gus Fring (Code Reviewer) checks the result against the saved plan and can send it back to Jesse once.
- **Full Team** has nine agents, with a separate analyst, staff scoring and three testers, for bigger changes.

Choose either one in the Orchestra menu.

## Commands

| Command           | Does                                      |
| ----------------- | ----------------------------------------- |
| `install`         | Install or upgrade (default)              |
| `status`          | Show what is installed                    |
| `doctor`          | Check this machine, change nothing        |
| `build-interface` | Rebuild the Orchestra button              |
| `uninstall`       | Remove Orchestra, keep your request files |

Options: `--yes` takes the defaults, `--no-interface` skips the button, `--stop-runs` lets uninstall cancel active runs, `--remove-data` lets uninstall delete request files.

## Good to know

- **T3 updates** usually need no action. Orchestra keeps your selected button and checks for the thread commands it needs. Run `npx @moudy99/orchestra doctor` if something stops working. A breaking change to T3's interfaces can still require an Orchestra update.
- Agents run on your own provider accounts. A Dev Squad run makes four agent calls (one more when Gus sends work back), and a Full Team run makes at least eight.
- A Git repo needs at least one commit before a run.
- In a Git repo the team works on an `orchestra/…` branch and is told never to push. Commit or stash your own changes first.
- Send another message in the same thread with Orchestra on to continue after T3's Stop button. Explicitly cancelling Orchestra ends that run.
- The button is built on your machine from T3 Code's public source (about ten minutes). No copy of the T3 Code interface is published.

Source, docs and issues: [github.com/moudy99/Orchestra](https://github.com/moudy99/Orchestra). Orchestra is an independent project, not affiliated with, endorsed by or maintained by T3 Tools, Inc.
