# Design · Any composer model can lead a run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `scripts/setup-shell.ts` · pure helpers: `pathFolders`, `hasFolder`, `withFolder`, `withoutFolder`, `gitShellFolder` and `shellOnPath`. `shellState` reads the saved machine and user PATH through PowerShell and checks each folder for `sh.exe`, because the installer's own PATH may come from Git Bash. `addShellFolder` reads the user `Path` without expanding it, appends the folder, writes it back with the same registry type, broadcasts `WM_SETTINGCHANGE` and writes `shell-path.json` in the Orchestra folder. `removeShellFolder` undoes exactly that. The PowerShell script is passed as `-EncodedCommand` and the values as environment variables, so no quoting reaches a shell. It stops on any error, writes its output as UTF-8, returns an empty value only when `Path` is absent, and ignores a failed broadcast.
- `scripts/setup.ts` · `offerShell` runs after a successful install and before the next steps. Uninstall calls `removeShellFolder` before tidying the folder.
- `extension/interface/orchestra/logic.ts` · `cannotConduct` names the cause and the fix.
- `OrchestraSwitch.tsx`, `OrchestraWindow.tsx`, `OrchestraHowTo.tsx`, `OrchestraThreadMark.tsx`, `OrchestraAgentDivider.tsx` · larger logo sizes.
- `scripts/payload-sources.ts` · version 3.2.3.
