# Evidence · Installing several orchestrations

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item          | Result                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-15 | T001 baseline | Branched `037-install-orchestrations` from `036-generic-engine` at deae58e, because phase 4 installs the phase 3 engine and that PR is not merged yet. Read phase 4 of the 2.0 plan and the installer files: `scripts/setup-host.ts` (375 lines, one `workflowName`), `scripts/package-extension.ts`, `scripts/setup.ts`, `installer/windows/{install,verify,manifest}.ts`, `tests/{install-extension,npm-installer}.test.ts`. |

| 2026-12-15 | T002–T007 workflows table | `workflows` lists `orchestra` and `orchestra-full-team`. Registration, foreign detection, snapshot skipping, uninstall and `workers` work over every owned file; a version registers the engine shim only when that version ships `lib/adapters/t3/orchestra.js`, so a 1.x payload still registers one file. Tests: both files under one marker, a hand-written `orchestra.ts` refuses the install by name, the snapshot leaves both out, uninstall removes both and leaves a changed one, and `workers` sees a run of either name. |
| 2026-12-15 | T009–T010 pre-release versions | `2.0.0-dev.1` installs and `2.0.0-dev.2` upgrades it; `2.0.0-beta.1` is refused. |
| 2026-12-15 | T013–T014 seed, publish, status | `install` runs `orchestra-lib seed` after registration and `orchestra-lib publish` after the interface build, warning instead of failing when the CLI is absent. `status` and `doctor` print the orchestration count, the starter and any damaged entries. |

## Remaining

- T015 and T017, the interface patch table and its fixtures.
- T016, the payload: the engine modules, `lib/full-team.v2.json`, `bin/orchestra-lib.cjs`, the `orchestra-runtime.js` esbuild bundle that keeps `zod` out of the payload, and the version bump to `2.0.0-dev.1`.

## Not observed

- The interface patches (P1 to P12) cannot be compiled in this environment: the T3 Code web build is killed for lack of memory on a 1 GB box. They are fixture-tested here; the real build must run on the owner's machine with `--t3 0.1.16` before merge.
- An install over a real 1.1.0 installation on Windows is the owner's check.
- The phase 0 spike results (S1 to S4) are still not observed, so the read-only runtime mode remains one empty table in `src/adapters/t3/kinds/mode.ts`.
