# Orchestra for T3 Code

Run a Full Team of AI agents, or any orchestration you design in chat, on one change inside [T3 Code](https://github.com/pingdotgg/t3code). Your thread conducts the run: an analyst agrees the scope with you, then a planner, an implementer, reviewers, testers and a reporter do the work, each as a T3 Code subagent on its own model.

```
npx @moudy99/orchestra@latest
```

## Requirements

- Windows x64 and Node.js 24.12 or newer
- T3 Code 0.1.16, opened at least once. Other versions are refused
- Git, for building the Orchestra button. The project you change can be a Git repository or a plain folder

## Commands

- `install` installs Orchestra and builds the Orchestra button. This is the default.
- `status` shows what is installed.
- `doctor` checks this machine and changes nothing.
- `uninstall` removes Orchestra and keeps your request files.
- `build-interface` builds or rebuilds the Orchestra button.

Options: `--yes` uses the defaults without asking, `--no-interface` skips the button, `--stop-runs` lets uninstall cancel active workflow runs, and `--remove-data` lets uninstall delete request files.

## After installing

1. For the button choose **View → Use Custom Frontend** in T3 Code, paste the folder the installer printed and choose **Trust and Use**. Only you can make that choice. **View → Restore Bundled Frontend** switches back. After an upgrade reload T3 Code (Ctrl+R).
2. Turn on the **Orchestra** switch in the composer, pick an orchestration and send your request. The run lives in the thread, which asks you with T3 Code's own question card: about open questions, about a failed step (retry or stop) and about bug evidence it cannot settle.
3. With Orchestra on, a message sent after a run has finished starts the next run in the same thread. Turn the switch off to talk to the thread's agent.
4. **Open Orchestra** in the switch's menu shows runs by orchestration with each agent's model, times and result for the 50 newest runs, each orchestration as a flowchart with editable agent names and models, and how to add your own.
5. Type `/` and pick `/add-orch` to design a new orchestration step by step, or `/edit-orch` to choose one to change. The designer asks in the thread whether to save, and nothing is saved until you choose Save. Orchestra never edits T3 Code settings.

In a Git repository a writer commits on an `orchestra/` branch and is told never to push. The run works in the project folder and leaves it on that branch, so commit or stash your own changes first. In a folder without Git the team changes the files directly, with no branch and no commit.

An upgrade keeps your orchestrations and request files. Installing 3.0 over 2.0 removes the 2.0 workflows, so let their runs finish and answer an open Save question first. To go back to 2.0.2, run `uninstall` first. Steps 2 to 5 need the Orchestra button.

3.0.0 is the first release in which the thread conducts the run. Runs of a small orchestration (five agent steps on three models) were observed live, each conducted by a Claude thread. A Full Team run on 3.0 and Codex as conductor or agent have not been observed yet, so please report anything that misbehaves. A run you interrupted keeps its thread busy: use a new thread. An agent whose provider is not signed in or licensed fails, and the run asks you to retry or stop.

The button is built on your machine from T3 Code's public source and takes about ten minutes. No copy of the T3 Code interface is published.

Orchestra is an independent project. It is not affiliated with, endorsed by or maintained by T3 Tools, Inc. Source and limits: [github.com/moudy99/Orchestra](https://github.com/moudy99/Orchestra).
