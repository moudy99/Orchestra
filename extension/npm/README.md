# Orchestra for T3 Code

Run a Full Team of AI agents, or any orchestration you design in chat, on one change inside [T3 Code](https://github.com/pingdotgg/t3code). An analyst agrees the scope with you. After you approve, a planner, an implementer, reviewers, testers and a reporter do the work, each in its own thread.

```
npx @moudy99/orchestra@latest
```

## Requirements

- Windows x64 and Node.js 24.12 or newer
- T3 Code 0.1.16, opened at least once. Other versions are refused
- Git, for the Orchestra button and for the project you want to change

## Commands

- `install` installs Orchestra and builds the Orchestra button. This is the default.
- `status` shows what is installed.
- `doctor` checks this machine and changes nothing.
- `uninstall` removes Orchestra and keeps your request files.
- `build-interface` builds or rebuilds the Orchestra button.

Options: `--yes` uses the defaults without asking, `--no-interface` skips the button, `--stop-runs` lets uninstall cancel active runs, and `--remove-data` lets uninstall delete request files.

## After installing

1. In T3 Code turn on **Settings → Labs → Workflows**. Orchestra never edits T3 Code settings.
2. For the button choose **View → Use Custom Frontend**, paste the folder the installer printed and choose **Trust and Use**. Only you can make that choice. **View → Restore Bundled Frontend** switches back.
3. Turn on the **Orchestra** switch in the composer, pick an orchestration and send your request. Orchestra accepts the scope approval only from the T3 Code app.
4. **Open Orchestra** in the switch's menu shows runs by orchestration, each orchestration as a flowchart with editable agent names and models, and how to add your own.
5. Type `/add-orch` and describe a team to design a new orchestration, or `/edit-orch <id>` to change one. Nothing is saved until you choose Save in the Orchestra window.

An upgrade from 1.1.0 keeps your request files, and the 1.x workflow stays registered so its runs can finish. Steps 3 to 5 need the Orchestra button. 2.0.0 is the first release of the generic engine and the designer: their first live runs are being recorded now, so please report anything that misbehaves.

The button is built on your machine from T3 Code's public source and takes about ten minutes. No copy of the T3 Code interface is published.

Orchestra is an independent project. It is not affiliated with, endorsed by or maintained by T3 Tools, Inc. Source and limits: [github.com/moudy99/Orchestra](https://github.com/moudy99/Orchestra).
