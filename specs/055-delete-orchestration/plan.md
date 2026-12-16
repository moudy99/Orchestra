# Design · Delete an orchestration from the Orchestra window

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/logic.ts` · `archivePlan(entry, id)` returns the command, the folder to run it in and the starter's path for the environment, or nothing when the id or the folder fails its rule. `gone(snapshot, id)` says whether the library archived the orchestration or no longer lists it.
- `extension/interface/orchestra/useOrchestraDelete.ts` · new. It uses `terminalEnvironment.open`, `write` and `close` of T3 Code, as T3 Code's own welcome page does for a sign-in command, under the fixed thread id `orchestra-library` and a new terminal id for each delete. It reads `/orchestra/library.json` every half second, 30 times at most.
- `extension/interface/orchestra/state.ts` · `libraryChanged()` sends the event `orchestra:library`, and `useLibrary` reads the library again on it, as it does on focus.
- `extension/interface/orchestra/OrchestraDefinitions.tsx` · the Delete button and its alert dialog in the detail view.
- `scripts/payload-sources.ts` · ships the new file.
- No composer patch changes. The library, its CLI and the installer are unchanged: `archive` and `restore` exist since 2.0.

## Tests

- `tests/orchestra-ui-logic.test.ts`: the command for a folder with a space, no command for eight bad ids and six bad folders, and `gone` for a listed, an archived and a missing orchestration.
- `tests/payload-coverage.test.ts` already checks that every file the interface imports is shipped.
