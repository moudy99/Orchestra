# Integration evidence

Baseline recorded 2026-12-12 on 0.1.14. Rechecked 2026-12-14 on 0.1.16, the installed desktop and its bundled server. Recheck release tags before making a support claim for another version.

## Versions on 2026-12-14

| Item | Value | How it was read |
| --- | --- | --- |
| Installed desktop | T3 Code (Beta) 0.1.16, per-user install | File version of the executable |
| Bundled server and CLI | `t3 v0.1.16` | `t3 --version` through the launcher in the T3 home folder |
| Matching source | [v0.1.16](https://github.com/pingdotgg/t3code/tree/v0.1.16), commit `64fe9a63` | Tag lookup |
| Newer builds | `v0.1.17-nightly.*` only | Release list. Not installed and not tested |

## Findings on 0.1.16

| Surface | Evidence | Verdict |
| --- | --- | --- |
| Stock composer button | No contribution, plugin or extension interface exists in [the composer sources](https://github.com/pingdotgg/t3code/tree/v0.1.16/apps/web/src/components/chat). The controls are fixed components | Unsupported. Source inspection. US1's first criterion cannot pass on this version |
| Custom frontend | [Custom frontends](https://github.com/pingdotgg/t3code/blob/v0.1.16/docs/user/custom-frontends.md) are in the stable build. The user chooses View → Use Custom Frontend and Trust and Use. View → Restore Bundled Frontend goes back | Supported alternate path. Needs the user's own trust choice and a rebuild for each T3 version |
| Building that frontend | A local build of the v0.1.16 web interface containing the Orchestra button | Observed, see [033 progress](../033-ship-live-extension/progress.md). Pressing the button in T3 Code stays open under 033 T019 |
| ACP provider | [Setup](https://github.com/pingdotgg/t3code/blob/v0.1.16/docs/user/providers-acp.md). Options appear only under that provider | Not a global button. Not tested live. No authorization was sought because the owner chose the custom frontend |
| Workflows | [Labs workflows](https://github.com/pingdotgg/t3code/blob/v0.1.16/docs/user/workflows.md) and [authoring](https://github.com/pingdotgg/t3code/blob/v0.1.16/skills/t3-workflows/SKILL.md). Off by default. The user turns them on in Settings → Labs | Chosen execution owner for the pilot. Observed live, see below. A restart during a run is unproved |
| Starting a run | The web interface has no call that starts a run. Runs start from the `t3 workflow start` command, a trigger or another workflow | A button cannot start a run directly. It can only prepare the message for an agent that runs the command |
| Skills | Provider skills appear in the `/` and `$` menus | Supported, per provider. Not used: an instruction file under Orchestra's own folder avoids writing into provider folders |
| Trademark | [TRADEMARK.md](https://github.com/pingdotgg/t3code/blob/v0.1.16/TRADEMARK.md) requires a published custom build to drop T3 branding and state that it is unofficial | Orchestra publishes no built copy of the T3 interface. The button is added by a local build on the user's machine |

## Live observations on the owner's installation

The owner authorized tests on their own installation against a throwaway repository, with a few small paid runs. No disposable Windows profile was used. Orchestra edited no T3 setting. The owner turned on Workflows.

| Date | Experiment | Observed result | Requirement |
| --- | --- | --- | --- |
| 2026-12-14 | A workflow file that imports code from a folder outside the workflows folder | Loaded and completed with a typed result. No agent ran | FR03, FR06 |
| 2026-12-14 | Full Team run 1: one model, project folder | Scope question, plan, commit on a run branch, review and three parallel testers ran in order in separate threads. The run stopped because the interface tester reported checks it could not run on a project with no interface | FR04 |
| 2026-12-14 | Full Team run 2: revision requested at the scope question | The analyst revised the requirements and a second question showed the new revision. The implementer then refused to work because the text still said it was not approved, and reported a commit that did not exist | FR04, FR05 |
| 2026-12-14 | Duplicate start with the same key | Returned the first run. No second run | FR05 |
| 2026-12-14 | Stop chosen at the scope question | Run ended with no agent thread and no change | FR05 |
| 2026-12-14 | Run cancelled while waiting | Run ended as cancelled. No agent thread | FR05 |
| 2026-12-14 | Request file missing | The first step failed with the file named | FR05 |
| 2026-12-14 | Install, uninstall and reinstall with the pilot installer | One workflow file was written and removed. Other workflow files and the settings file kept their digests. Request files were kept by default | FR02 |

Not observed: a T3 restart during a run, a T3 update with Orchestra installed, and the actual model identity of each thread as reported by the provider. Version mismatch was exercised only against a simulated host in tests.

## Decision

Recorded in [the architecture guide](../../docs/ARCHITECTURE.md#execution-owner). T3 Labs Workflows own durable execution. The entry point is an Orchestra button added by a locally built custom frontend, with a typed sentence as the fallback. The owner chose this on 2026-12-14, knowing that the button needs a rebuild after each T3 update. The stock-composer button stays unsupported until T3 offers an extension point. Implementation is specified in [033](../033-ship-live-extension/spec.md).
