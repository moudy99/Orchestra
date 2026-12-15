# Evidence · Installing several orchestrations

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item          | Result                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-15 | T001 baseline | Branched `037-install-orchestrations` from `036-generic-engine` at deae58e, because phase 4 installs the phase 3 engine and that PR is not merged yet. Read phase 4 of the 2.0 plan and the installer files: `scripts/setup-host.ts` (375 lines, one `workflowName`), `scripts/package-extension.ts`, `scripts/setup.ts`, `installer/windows/{install,verify,manifest}.ts`, `tests/{install-extension,npm-installer}.test.ts`. |

## Not observed

- The interface patches (P1 to P12) cannot be compiled in this environment: the T3 Code web build is killed for lack of memory on a 1 GB box. They are fixture-tested here; the real build must run on the owner's machine with `--t3 0.1.16` before merge.
- An install over a real 1.1.0 installation on Windows is the owner's check.
- The phase 0 spike results (S1 to S4) are still not observed, so the read-only runtime mode remains one empty table in `src/adapters/t3/kinds/mode.ts`.
