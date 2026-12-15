# Evidence · Installing several orchestrations

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item          | Result                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-15 | T001 baseline | Branched `037-install-orchestrations` from `036-generic-engine` at deae58e, because phase 4 installs the phase 3 engine and that PR is not merged yet. Read phase 4 of the 2.0 plan and the installer files: `scripts/setup-host.ts` (375 lines, one `workflowName`), `scripts/package-extension.ts`, `scripts/setup.ts`, `installer/windows/{install,verify,manifest}.ts`, `tests/{install-extension,npm-installer}.test.ts`. |

| 2026-12-15 | T002–T007 workflows table | `workflows` lists `orchestra` and `orchestra-full-team`. Registration, foreign detection, snapshot skipping, uninstall and `workers` work over every owned file; a version registers the engine shim only when that version ships `lib/adapters/t3/orchestra.js`, so a 1.x payload still registers one file. Tests: both files under one marker, a hand-written `orchestra.ts` refuses the install by name, the snapshot leaves both out, uninstall removes both and leaves a changed one, and `workers` sees a run of either name. |
| 2026-12-15 | T009–T010 pre-release versions | `2.0.0-dev.1` installs and `2.0.0-dev.2` upgrades it; `2.0.0-beta.1` is refused. |
| 2026-12-15 | T013–T014 seed, publish, status | `install` runs `orchestra-lib seed` after registration and `orchestra-lib publish` after the interface build, warning instead of failing when the CLI is absent. `status` and `doctor` print the orchestration count, the starter and any damaged entries. |

| 2026-12-15 | T015 patch table and fixtures | Rows P1 and P2 with a checked-in v0.1.16 composer fixture: one anchor each, applied once, idempotent, and the patched file differs only by the inserts. A missing or doubled anchor stops with its patch id. The table also runs against a real checkout when one is present. |
| 2026-12-15 | T016 payload | The payload carries the engine, `library/io.js`, `library/node-io.js`, `lib/full-team.v2.json`, the patch table and `2.0.0-dev.1`. The coverage test walks the sources from `requests.ts`, `orchestra.ts` and `full-team.ts` and fails on any missing module, without needing a build. |
| 2026-12-15 | Scope split | By the owner's decision the phase 5 work moved to `038-composer-orchestra`: the components, patch rows P3 to P12, their fixtures and the `ui: 2` claim. This spec stays phase 4. |

## Remaining

- The owner's re-run of `npm run check` and the real interface build on Windows at this head, before merge.
- An install over a real 1.1.0 installation on Windows, which is the owner's check.

| 2026-12-15 | CLI bundle in the payload | `npm run cli:build` bundles `extension/bin/orchestra-lib.ts` with esbuild (`--bundle --platform=node --target=node24 --format=cjs`) into `dist/bin/orchestra-lib.cjs` (826 KB, and `node dist/bin/orchestra-lib.cjs list` answers). The payload ships it as `bin/orchestra-lib.cjs` beside `orchestra-lib.cmd`, `check` builds it before the tests, and `tests/payload-coverage.test.ts` fails when either entry or either file is missing. The engine stays plain modules, as the reviewer decided; only the CLI is bundled. |
| 2026-12-15 | T013 seed and install twice | `tests/npm-installer.test.ts` installs the real payload (the bundle, the launcher, the templates and the shims listed in `scripts/payload-sources.ts`) into an empty machine, then runs the installed `bin/orchestra-lib.cjs seed` and `publish` the way `scripts/setup.ts` does. It asserts one starter in `data/orchestrations/library.json` and a published `interface/0.1.16/orchestra/library.json` that passes `librarySnapshotSchema`. A second install reuses the registration, and seeding again still leaves one entry. The test fails when `bin/orchestra-lib.cjs` is not in the payload, which is the gap the reviewer found. |
| 2026-12-15 | T008 partial 2.0 layout | Refused by name. `partialLayout` in `scripts/setup-host.ts` reports the workflow files a registered version should have registered but does not, `checkCompatibility` returns `partial-layout` with those names as items, and `installRefused` prints "Orchestra's workflow files are incomplete: orchestra.ts is missing". `tests/install-extension.test.ts` installs a 2.0 payload, deletes `orchestra.ts`, installs again and asserts the refusal, the name and that nothing was written. |
| 2026-12-15 | T018 Windows build recorded | Observed on the owner's Windows machine at `f4799a9` (reviewer's comment on PR 71): `npm run check` 674 tests, 671 pass, 0 fail, 3 skipped; the real interface build `node extension/interface/build.mjs --t3 0.1.16` finishes in 1m 20s and the marker records `"ui": 2` and `"patches": ["P1","P2"]`. |

## Not observed

- The interface patches (P1 to P12) cannot be compiled in this environment: the T3 Code web build is killed for lack of memory on a 1 GB box. They are fixture-tested here; the real build must run on the owner's machine with `--t3 0.1.16` before merge.
- An install over a real 1.1.0 installation on Windows is the owner's check.
- The phase 0 spike results (S1 to S4) are still not observed, so the read-only runtime mode remains one empty table in `src/adapters/t3/kinds/mode.ts`.

## Handoff

- **Head**: the commit that carries this file on `037-install-orchestrations`, PR #71, ready for review.
- **Proven here**: `npm run check` 677 tests, 661 passing; the 15 failures are this box's git 2.34.1 lacking `worktree list -z`, the same as `main`. `npm run demo` completes. The payload test proves every module the shims import plus the CLI bundle and its launcher. T013 seeds and publishes through the installed CLI and leaves one starter after a second install. T008 refuses a partial 2.0 layout by name.
- **Proven on Windows (the reviewer, `f4799a9`)**: 674 tests, 671 pass, 0 fail, 3 skipped; the real interface build finishes in 1m 20s and the marker records `"ui": 2` and `["P1","P2"]`.
- **Unproven**: an install over a real 1.1.0 installation on Windows, and a live run of `orchestra` on T3 Code 0.1.16. The phase 0 spike results are still not observed, so the read-only runtime mode stays one empty table.
- **Next step**: the owner re-runs `npm run check` and the interface build on Windows at this head; if both are clean this PR merges by rebase. Phase 5 is `038-composer-orchestra` (PR 72).
- **Decisions**: T016 is answered by the reviewer: keep the engine as plain modules, bundle only the CLI. T017 moved to 038.
- **Correction**: an earlier comment on this PR named `07b9df3` as the commit that bundled the CLI. That commit was never pushed and this branch carried none of it, so the work was redone here and is in the head above.
