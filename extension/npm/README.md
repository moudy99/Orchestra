<div align="center">

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-logo.svg" alt="Orchestra logo" width="220">

# Orchestra for T3 Code

**A full AI engineering team for one change, inside T3 Code.**

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-intro.gif" alt="The Orchestra logo folds into Claude at the centre of its staff; arms from Claude become GLM as planner, Codex as coder, DeepSeek as reviewer and Gemini as tester, and Claude collects their results as notes on the staff" width="100%">

</div>

Describe a change once. An analyst clarifies it with you, then a planner, an implementer, reviewers and testers work it through a fixed route with bounded corrections. Each agent is a T3 Code subagent on the model you pick.

## Install

Needs Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 (opened once) and Git for Windows.

```
npx @moudy99/orchestra@latest
```

Then in T3 Code choose **View → Use Custom Frontend**, paste the folder the installer printed and choose **Trust and Use**. If the installer adds Git's `bin` folder to your PATH, restart T3 Code.

## Use

1. Turn on the **Orchestra** button in the composer, pick an orchestration (Full Team by default) and send your request.
2. The composer's model leads the run. Pick each agent's model and effort in the Orchestra menu.
3. Answer the team's questions in the thread. In a Git repository the work lands on an `orchestra/…` branch and agents are told never to push, so commit or stash your own changes first.
4. **Open Orchestra** shows your runs, each orchestration as a flowchart, and how to add your own.

Design your own team with `/add-orch`, or change one with `/edit-orch`.

## Commands

| Command           | Does                                      |
| ----------------- | ----------------------------------------- |
| `install`         | Install or upgrade (default)              |
| `status`          | Show what is installed                    |
| `doctor`          | Check this machine, change nothing        |
| `build-interface` | Rebuild the Orchestra button              |
| `uninstall`       | Remove Orchestra, keep your request files |

Options: `--yes` takes the defaults, `--no-interface` skips the button, `--stop-runs` lets uninstall cancel active runs, `--remove-data` lets uninstall delete request files.

## Limits

- Only T3 Code 0.1.16. A T3 Code update needs a new Orchestra release.
- Runs use your own provider accounts. A Full Team run starts at least eight agents.
- A Git repository needs at least one commit before a run.
- The button is built on your machine from T3 Code's public source (about ten minutes). No copy of the T3 Code interface is published.

Source, docs and issues: [github.com/moudy99/Orchestra](https://github.com/moudy99/Orchestra). Orchestra is an independent project, not affiliated with, endorsed by or maintained by T3 Tools, Inc.
