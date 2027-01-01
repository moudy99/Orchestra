# Spec · macOS support

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a macOS user, I want Orchestra to install and build its Orchestra button from the checkout, so the installer, the launchers and the T3 Code integration work as they do on Windows.

- FR-001 Orchestra's home folder on macOS is `~/Library/Application Support/Orchestra`. Windows keeps `%LOCALAPPDATA%\Orchestra` and Linux uses `~/.orchestra`. Setup, the CLI and the launchers resolve the same folder, and Orchestra never selects the custom frontend itself.
- FR-002 The payload and an installed version ship POSIX launchers `orchestra-run`, `orchestra-lib` and `start` beside the Windows `.cmd` launchers. They are LF `/bin/sh` scripts with the executable bit. `start` checks its ticket before calling T3 Code's CLI: a malformed ticket prints `Usage: start TICKET` and exits 64, a missing `~/.t3/bin/t3` exits 127, and a valid ticket starts `orchestra-full-team` with the ticket input. Installing again over staged files whose digests already match repairs a lost executable bit on those three launchers.
- FR-003 On macOS setup uses `~/.t3/bin/t3` instead of `t3.cmd`, accepts arm64 or x64, and labels the system `macOS <arch>`. The quick button path finds T3 Code's archive in `T3 Code*.app/Contents/Resources/app.asar` under `/Applications` or `~/Applications`, preferring `T3 Code.app`, and `ORCHESTRA_T3_ARCHIVE` overrides the archive path on any platform. The npm package and its manifest accept x64 and arm64 on Windows and macOS (manifest architecture `universal`), so a package built on one architecture installs on either.
- FR-004 On POSIX the setup lock uses a short socket name under the temporary folder so the address stays inside the 104-byte unix socket limit. When the socket file exists but no listener answers, setup takes a short exclusive guard, probes once, removes the stale socket only when it is a socket and retries; a live listener or any other file at the lock address keeps the lock refused and leaves the file untouched. Two setups starting together on an abandoned socket get one lock.
- FR-005 View menu hints omit Alt outside Windows, in setup and at the end of an interface build. The installer never changes the selected frontend, and its next steps name the Orchestra button folder.
- FR-006 The interface build reads the T3 Code version through `T3CODE_CLI_PATH` or `~/.t3/bin/t3` off Windows and starts the T3 CLI directly off Windows without a shell, so a path with shell metacharacters runs as given. The button's call matching recognizes POSIX entry paths under `active` and `versions/<version>` when the root, separator style and prompt file belong to its own home folder, and refuses dot segments and dot-only or doubled-dot version names.
- FR-007 The conductor, entry and designer prompts name the POSIX launchers on macOS and Linux, the `.cmd` launchers on Windows, and the Orchestra home folder on each platform. Every conductor command names its `orchestra-run.cmd` form for Windows, and the designer's naming rules stay unchanged.
- FR-008 The npm package lists Windows and macOS for x64 and arm64, its manifest is `universal`, the READMEs describe macOS prerequisites, folder and menu steps, and the validation workflow runs on macOS beside Windows and Linux. The review check list and PR guide name the macOS job too.

## Acceptance

1. On macOS arm64 with T3 Code 0.1.16, `doctor` reports macOS arm64 and a present T3 Code 0.1.16, and `install --yes` stages the three launchers executable plus the workflow shim.
2. `build-interface --yes` builds the button from T3 Code's sources, publishes the library and writes the 0.1.16 marker; the launchers run from the installed folder.
3. A button on a macOS `active` entry shows a call sent by an earlier version folder and ignores a call from another home folder or another prompt file.
4. `npm run check` passes on macOS: formatting, lint, both type checks, team check, CLI build, tests and documentation links.
5. Two setups starting together on an abandoned socket get one lock; a regular file at the lock address is refused and kept.
6. `npm run package` writes a package whose `os` is `win32` and `darwin`, whose `cpu` lists `x64` and `arm64`, and whose manifest accepts either architecture.
