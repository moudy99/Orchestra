# Design · Delete an orchestration from the Orchestra window

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/logic.ts` · `archivePlan(entry, id)` returns the command, the folder to run it in and the starter's path for the environment, or nothing when the id or the folder fails its rule. `gone(snapshot, id)` says whether the library archived the orchestration or no longer lists it. `runArchive(ports)` opens, writes, reads the library every half second, 30 times at most, waits once more after the change so the command can finish, and always closes.
- `extension/interface/orchestra/useOrchestraDelete.ts` · new. It gives `runArchive` the ports of T3 Code: `terminalEnvironment.open`, `write` and `close` on the primary environment, under the fixed thread id `orchestra-library` and a new terminal id for each delete, and a read of `/orchestra/library.json`. T3 Code's welcome page uses the same three calls from the web app, and its server's `ProjectSetupScriptRunner` is the precedent for a command written with no view attached: like it, the terminal gets `T3CODE_TERMINAL_SHELL` and `COLORTERM` empty.
- `extension/interface/orchestra/state.ts` · `libraryChanged()` sends the event `orchestra:library`, and `useLibrary` reads the library again on it, as it does on focus.
- `extension/interface/orchestra/OrchestraDefinitions.tsx` · the Delete button and its alert dialog in the detail view. A delete goes back to the list and resets a deleted default.
- `extension/interface/orchestra/OrchestraSwitch.tsx` · an archived orchestration is not the chosen one.
- `scripts/payload-sources.ts` · ships the new file.
- No composer patch changes. The library, its CLI and the installer are unchanged: `archive` and `restore` exist since 2.0.

## Tests

- `tests/orchestra-ui-logic.test.ts`: the command for a folder with a space and for one with an accent and an apostrophe, no command for nine bad ids and six bad folders, `gone` for a listed, an archived and a missing orchestration, and the order of the calls of a delete that succeeds, times out, cannot write and cannot open.
- `tests/payload-coverage.test.ts` already checks that every file the interface imports is shipped.
