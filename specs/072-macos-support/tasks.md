# Tasks · macOS support

[Spec](spec.md) · [Design](plan.md) · [Evidence](progress.md)

- [x] T001 FR-001/002/003/004 Home folder, POSIX launchers, archive lookup and setup lock, with tests in `tests/reuse-button.test.ts`, `tests/install-extension.test.ts`, `tests/npm-installer.test.ts`, `tests/fast-first-install.test.ts`, `tests/payload-coverage.test.ts`, `tests/resume-cli.test.ts` and `tests/isolate-workspace.test.ts`. The lock race, the non-socket file refusal and the reinstall mode repair are tested in `tests/install-extension.test.ts`; the resume test drives the POSIX `t3` launcher stub too.
- [x] T002 FR-005/006/007 Doctor and menu hints, the interface build, the button's POSIX entry matching and the conductor, entry and designer prompts, with tests in `tests/orchestra-ui-logic.test.ts`, `tests/reuse-button.test.ts` and `tests/interface-patches.test.ts`.
- [x] T003 FR-008 README, npm README, package manifest (`win32`/`darwin`, `x64`/`arm64`, universal manifest) and the `macos-latest` validation job, with the package metadata tested in `tests/npm-installer.test.ts` and the review check list updated.
- [x] T004 A disposable-profile install and button build on macOS, a real-profile install, the spec, register, docs index and handoff.
- [x] T005 Resolve the local review: the guarded atomic setup lock, the universal package architecture, POSIX archive joins, the Windows `.cmd` commands in `conduct.md`, shell-free build capture and menu hints, reinstall mode repair, strict entry paths, the POSIX resume stub and the review docs.
- [x] T006 Resolve the pre-push review: a probe error or timeout keeps a live socket, a live guard blocks even when aged, long temporary folders fall back to `/tmp`, UNC entry paths match, the failed-submit line names both launchers, and the npm installer fixture installs into the same home the CLI reads.
