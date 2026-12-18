<div align="center">

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-logo.svg" alt="Orchestra logo" width="220">

# Orchestra for T3 Code

**A whole AI dev team for one change, right inside T3 Code.**

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-intro.gif" alt="The Orchestra logo folds into Claude at the centre of its staff; arms from Claude become GLM as planner, Codex as coder, DeepSeek as reviewer and Gemini as tester, and Claude collects their results as notes on the staff" width="100%">

</div>

You describe a change once. An analyst asks you about anything unclear, then a planner, a coder, reviewers and testers take turns on it, each one handing the work to the next and sending it back when something needs fixing. Every agent is a T3 Code subagent running on the model you choose.

<a href="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-tour.mp4"><img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/orchestra-tour.png" alt="Play the 70-second tour of an Orchestra run" width="100%"></a>

## Install

You need Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 (opened at least once) and Git for Windows.

```
npx @moudy99/orchestra@latest
```

Then in T3 Code open **View → Use Custom Frontend**, paste the folder the installer printed and pick **Trust and Use**. If the installer added Git to your PATH, restart T3 Code.

## How to use

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-menu.png" alt="The Orchestra menu with Full Team selected and a model next to each of its nine agents" width="340" align="right">

1. **Turn it on and pick a team.** Click the Orchestra button in the composer and switch it on. Full Team is ready to go, and you can change any agent's model and effort from the same menu. The composer's model leads the run.
2. **Send one task.** Write it like any other message. In a Git repo the team works on an `orchestra/…` branch and is told never to push, so commit or stash your own changes first.
3. **Answer a few questions.** Pick an option or write your own answer.
4. **Let the team work.** Each agent finishes its part and passes the turn on. The thread and the menu show who's working.
5. **Look back any time.** Every run stays under Open Orchestra → Runs, with what each agent was asked and what it returned.

<br clear="right">

|                                                                               Send one task                                                                                |                                                                               Answer the questions                                                                                |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|      <img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-send.png" alt="A task typed in the composer with Dev Team selected" width="420">       | <img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-questions.png" alt="The analyst asks which date format to accept, with three options" width="420"> |
|                                                                           **Watch the handoffs**                                                                           |                                                                               **Check the history**                                                                               |
| <img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-handoff.png" alt="Megan finishes the implementation and Kelsey starts testing" width="420"> |             <img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-history.png" alt="The Runs screen listing each step of a run" width="420">             |

### Make your own team

Open a team under **Open Orchestra → Definitions** to see its steps as a flowchart. Type `/add-orch` in the composer to design a new one, or `/edit-orch` to change one.

<img src="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@main/docs/assets/guide-teams.png" alt="The Definitions tab with Full Team and Bug Squad" width="640">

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

- It works with T3 Code 0.1.16 only. A T3 Code update needs a new Orchestra release.
- Agents run on your own provider accounts, and a Full Team run starts at least eight of them.
- A Git repo needs at least one commit before a run.
- A stopped run can't be resumed.
- The button is built on your machine from T3 Code's public source (about ten minutes). No copy of the T3 Code interface is published.

Source, docs and issues: [github.com/moudy99/Orchestra](https://github.com/moudy99/Orchestra). Orchestra is an independent project, not affiliated with, endorsed by or maintained by T3 Tools, Inc.
