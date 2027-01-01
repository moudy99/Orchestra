# Evidence · macOS support

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2027-01-02 · Started from upstream `main` at 0bf0f77 (3.6.0). The owner asked to port Orchestra to macOS, running the worker on Mistral-5 under an orchestrator that checked every change. The branch is `072-macos-support`.

## T001 · Home, launchers, archive and lock

Baseline on macOS before any edit: `npm test` had 9 failures. 8 were in `tests/install-extension.test.ts`, where the setup lock address `orchestra-setup-<64 hex>.sock` under the per-user temporary folder is longer than macOS's 104-byte unix socket limit and `listen` failed with `EINVAL`, so every lock was refused. The ninth was in `tests/isolate-workspace.test.ts`, which expected an upper-case folder path to differ off Windows; APFS is case-insensitive by default.

Offline: `tests/install-extension.test.ts` checks that the three POSIX launchers land with the executable bit off Windows; `tests/reuse-button.test.ts` lists them among the active files; `tests/npm-installer.test.ts` and `tests/resume-cli.test.ts` resolve the macOS home folder and the `t3` launcher; `tests/payload-coverage.test.ts` checks every launcher is LF with a `/bin/sh` shebang and executable off Windows; `tests/fast-first-install.test.ts` checks the Windows archive path with `t3Archive(root, "win32")` and the macOS path under `/Applications`; `tests/isolate-workspace.test.ts` compares inode and device of the two case variants and expects the result the filesystem gives.

## T002 · Doctor, interface build, button logic and prompts

Offline: `tests/orchestra-ui-logic.test.ts` adds macOS `active` and `versions/<version>` entry paths under `~/Library/Application Support/Orchestra` for the archive and stop plans, and refuses a root segment with `$`. `tests/reuse-button.test.ts` checks that a button on a macOS `active` entry recognizes a call sent by an earlier version folder and refuses another home folder or another prompt file.

## T003 · Docs, manifest and CI

`README.md` names macOS (Apple Silicon or Intel) as a prerequisite, the checkout install commands, the button folder and the menu steps on macOS and Windows. `extension/npm/README.md` names Windows x64 or macOS (arm64/x64). `scripts/package-extension.ts` lists `win32` and `darwin`; `.github/workflows/check.yml` adds `macos-latest` to the `verify` matrix.

## T004 · Local verification

Observed on a macOS arm64 host (Darwin 25.6.0, Node v26.15.1, Git 2.50.1, T3 Code Beta 0.1.16 in `/Applications/T3 Code (Beta).app`):

- `npm run check` passed: 866 tests, 865 passing, 0 failing, 1 skipped; 26 skills; links and indexes for 494 pages. `npm run package` and `npm run demo` passed.
- In a disposable profile (temporary `HOME` with a stub `~/.t3/bin/t3` reporting 0.1.16): `doctor` reported macOS arm64, Node, Git and T3 Code 0.1.16; `install --yes --no-interface` staged 3.6.0 with the three launchers at `0o755` and wrote `~/.t3/workflows/orchestra-full-team.ts`; `orchestra-run` printed its usage JSON, `orchestra-lib list` listed Dev Squad and Full Team, and `start` exited 64 on a malformed ticket; `build-interface --yes` built the button from T3 Code v0.1.16's sources in about two minutes with all 17 patches (P1 to P12b), wrote the marker naming `active/conduct.md` and host 0.1.16, and published `library.json` and `runs.json`.
- In the owner's profile: 3.6.0 installed under `~/Library/Application Support/Orchestra/versions/3.6.0`, the workflow shim written, the button built under `~/Library/Application Support/Orchestra/interface/0.1.16`, and `doctor` reported "Ready for Orchestra."

Not observed: the Orchestra button rendered inside T3 Code's Electron window. The installer does not change the selected frontend; the owner switches it by hand through View > Use Custom Frontend, then Trust and Use. The `verify (macos-latest)` job has not run on GitHub yet; it starts with the pull request. Windows behavior is unchanged by inspection (the Windows branch keeps the former named pipe, `t3.cmd`, `%LOCALAPPDATA%` and `Programs/t3code/resources/server.asar`), and the Windows and Linux jobs confirm it on the pull request.

## Review

2027-01-02 · A local review subagent reviewed the diff against `main` and the new spec documents without the author's conclusions. It reported 11 findings: 2 high, 5 medium and 4 low. None was rejected; each was fixed on the branch with a test where behavior changed.

| Finding | Severity | Resolution |
| --- | --- | --- |
| The POSIX stale-socket cleanup (probe, unlink, listen) was not atomic, so two setups starting together could both get a lease | High | `acquire` holds an exclusive `.guard` file (`wx`, cleared when older than 10 s) around the probe, the socket-only unlink and the retry listen. `tests/install-extension.test.ts` starts two lock calls together on a socket left by a killed process and expects one lease. |
| `package-extension.ts` wrote `architecture: process.arch` and `cpu: [process.arch]` while the publish workflow runs on Windows x64, blocking macOS arm64 | High | `PackageManifest.architecture` accepts `universal`; `architectureFits` is shared by `supports`, `checkCompatibility` and setup's system check; the package writes `architecture: "universal"`, `os: ["win32", "darwin"]`, `cpu: ["x64", "arm64"]`. `tests/npm-installer.test.ts` checks the package metadata and `tests/install-extension.test.ts` checks a universal manifest on an arm64 host and an x64-only manifest refused there. |
| `darwinArchive()` used host `path.join`, so its fallback path had backslashes on Windows CI | Medium | The macOS archive paths use `path.posix.join`. |
| `extension/conduct.md` commands dropped the Windows `.cmd` form | Medium | The resume, stop, start, bind, submit and answer commands each name the `orchestra-run.cmd` form for Windows beside the POSIX form. |
| The stale lock cleanup unlinked any file at the lock address before binding | Medium | `replaceStale` checks `lstatSync(address).isSocket()` before removing and otherwise refuses the lock; `tests/install-extension.test.ts` keeps a regular file at the address untouched. |
| `build.mjs` read `--version` through a shell string; on POSIX `$()` in `T3CODE_CLI_PATH` expanded | Medium | `capture` and `run` pass argument arrays off Windows; only a `.cmd` launcher uses the shell on Windows. `tests/interface-patches.test.ts` builds a launcher under a folder named `$(printf INJECTED)` and expects the literal stub's version. |
| Reinstalling over unchanged staged files left a lost executable bit, because `stage` skips matching digests and `makeExecutable` ran only in `write` | Medium | `InstallDeps.ensureModes` lets `setup-host.ts` re-apply `makeExecutable` to existing staged targets; a test and a disposable-profile reinstall after `chmod 0644` restore `0755`. |
| Entry matching accepted dot segments, dot-only or doubled-dot version names and backslash separators under a POSIX root | Low | `entryPath` rejects empty, `.` and `..` segments and invalid versions; `ourEntry` requires the cited path's separator style to match the entry's. Cases added to `tests/reuse-button.test.ts`. |
| The build's final lines always said to press Alt, and setup's `status` hint still did | Low | `build.mjs` chooses its guidance lines from the platform; setup's `selectedStatus` uses the menu-bar wording off Windows. `tests/interface-patches.test.ts` checks the guidance text, and FR-005 covers both places. |
| The POSIX `shown()` path in `orchestra-run` was never exercised because the resume test used a `.cmd` stub and returned early off Windows | Low | `tests/resume-cli.test.ts` writes a `/bin/sh` stub for `thread show` off Windows, canonicalizes the temporary project path for macOS, and runs the recovery assertions on every platform. |
| T004 was checked while the review was pending, and `docs/PR_REVIEW.md` and the review check list still named only Ubuntu and Windows | Low | T004 and T005 are aligned with this section, `docs/PR_REVIEW.md` names `verify (macos-latest)`, and `.github/review/client.mjs` and its test include the macOS check. |

After the fixes on the same macOS arm64 host: `npm run check` passed with 873 tests, 872 passing, 1 skipped and 0 failing; 26 skills; links and indexes for 498 pages. `npm run package` wrote `@moudy99/orchestra@3.6.0` with `os: ["win32", "darwin"]`, `cpu: ["x64", "arm64"]`, manifest architecture `universal` and 56 payload files; `npm run demo` completed. In a disposable macOS profile a stub `t3` reported 0.1.16: `doctor --yes` reported "Ready for Orchestra.", `install --yes --no-interface` staged the three launchers at `0o755` with the workflow shim, and after `chmod 0644` on `orchestra-run` a second install restored `0o755`.

Release note: `extension/interface/build.mjs` and `orchestra/logic.ts` changed, so the fingerprint of the button sources changed. The checked-in `0.1.17` overlay still matches the 3.6.0 release and `node scripts/check-overlays.ts` stops with `0.1.17.json was made from other button sources`; quick setup falls back to the local build. Before publishing a release from this branch, run `make-overlay` and upload the new download as the release steps describe. The T004 button build and real-profile install predate these review fixes; the changed build script, launchers and entry matching are covered by the offline tests above, and the button inside T3 Code's window is still not observed live.

### Second review before push

2027-01-02 · Before the first push, a second independent local review subagent reviewed `main...HEAD` and the spec documents. It reported 6 findings: 2 high, 3 medium and 1 low. All were fixed with tests.

| Finding | Severity | Resolution |
| --- | --- | --- |
| `occupied` treated every connection error as stale, so a live socket that answered `EACCES` (mode 000) was unlinked and replaced | High | `occupied` now treats only `ECONNREFUSED` and `ENOENT` as stale; a timeout or any other error counts as a live listener. A test creates a live socket, checks its inode, sets mode `000`, expects the lock refused and the inode unchanged. |
| A guard older than the TTL was cleared even while its process was alive, so a paused setup could lose its guard and a second process could get a lease | High | The guard is published atomically with `linkSync` and holds `{ pid, token }`. A guard whose process is alive blocks the lock regardless of file age; a dead guard is removed only when its token still matches; the critical section rechecks it is still the guard's owner before unlink and after listen. The test ages a live guard over an abandoned socket and expects refusal with the guard kept. |
| A long `TMPDIR` made the POSIX lock address longer than the 104-byte unix socket limit | Medium | `lockAddress` uses `tmpdir()` while the address fits in 100 bytes and falls back to `/tmp` otherwise. A test sets a long existing `TMPDIR`, checks the address length and acquires the lock. |
| UNC entry paths were refused because the leading `\\` split into a second empty segment | Medium | `plainEntry` allows one leading empty segment for POSIX or two for UNC and rejects empty segments elsewhere. `tests/reuse-button.test.ts` adds UNC active and earlier-version cases. |
| The conductor's failed-submit line named only `submit ... --failed`, without either launcher | Medium | It now names `orchestra-run submit ... --failed` for macOS and Linux and `orchestra-run.cmd submit ... --failed` for Windows; `tests/payload-coverage.test.ts` checks every command names both launcher forms. |
| The npm installer test installed into `<local>/Orchestra` while the spawned CLI read the platform home under `HOME=<local>` | Low | `libraryMachine()` sets `places.root` to `libraryHome(local)`, so install and CLI use one home on every platform. |

After the second review fixes on the same macOS arm64 host: `npm run check` passed with 878 tests, 877 passing, 1 skipped and 0 failing; 26 skills; links and indexes for 498 pages. `npm run package` wrote the universal package and `npm run demo` completed. In a disposable macOS profile a stub `t3` reported 0.1.16: `doctor --yes` reported "Ready for Orchestra." and `install --yes --no-interface` staged the three launchers at `0o755` with the workflow shim.
