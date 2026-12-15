# Tasks · Installing several orchestrations

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

- [x] T001 Read phase 4 of the 2.0 plan, `scripts/setup-host.ts`, `scripts/package-extension.ts`, `scripts/setup.ts`, `installer/windows/*` and the two installer test files. Record the baseline in [progress.md](progress.md). Branch `037-install-orchestrations` from `036-generic-engine`, because phase 4 installs the phase 3 engine.

## US1 to US4 · The workflows table and the upgrade path

- [x] T002 [US1] In `tests/install-extension.test.ts` reproduce the multi-file install. Assert both files exist, carry one marker and report one registration.
- [x] T003 [US1] In `scripts/setup-host.ts` add the `workflows` table and make `shim`, `registrations`, `foreignWorkflow`, `snapshot`, `unregister` and `workers` work over every owned file.
- [x] T004 [US2] In `tests/install-extension.test.ts` reproduce a foreign `orchestra.ts`. Assert the install is refused and names the file.
- [x] T005 [US2] In `scripts/setup-host.ts` check every target name in `foreignWorkflow` and skip every owned file in `snapshot`.
- [x] T006 [US3] In `tests/install-extension.test.ts` build the 1.1.0 fixture host and assert the upgrade keeps requests, adds the new shim and seeds once.
- [x] T007 [US3] In `scripts/setup-host.ts` recognise the 1.1.0 layout as an upgrade source.
- [x] T008 [US4] In `tests/install-extension.test.ts` reproduce a partial 2.0 layout and assert it is refused by name.

## US5 · Pre-release versions

- [x] T009 [US5] In `tests/install-extension.test.ts` and `tests/npm-installer.test.ts` reproduce `2.0.0-dev.1` then `2.0.0-dev.2`.
- [x] T010 [US5] In `installer/windows/manifest.ts` and `scripts/setup-host.ts` accept the optional `-dev.<n>` suffix.

## US6 to US8 · Uninstall, workers, seed and publish

- [x] T011 [US7] In `tests/install-extension.test.ts` reproduce uninstall with a changed file, and a run of each owned workflow name.
- [x] T012 [US7] In `scripts/setup-host.ts` remove every owned file and filter runs to every owned name.
- [x] T013 [US8] In `tests/npm-installer.test.ts` reproduce seeding into an empty library and installing twice.
- [x] T014 [US8] In `scripts/setup.ts` run `orchestra-lib seed` after registration and `orchestra-lib publish` after the interface build; add the library line to `doctor` and `status`.

## US9 · Payload and the patch table

- [x] T015 [US9] The patch table lives in `extension/interface/patches.mjs` with numbered rows, exact-once anchors, idempotency and a `.d.mts` for the tests. `tests/interface-patches.test.ts` proves rows P1 and P2 against a checked-in v0.1.16 composer fixture: one anchor each, applied once, a second run changes nothing, the patched file differs from the original only by the inserts, and a missing or doubled anchor stops with its patch id. The same test runs against a real checkout when one is present. Rows P3 to P12 need the phase 5 components and moved to `038-composer-orchestra`.
- [x] T016 [US9] In `scripts/payload-sources.ts` the payload carries the engine, the library path modules the request reader needs, `lib/full-team.v2.json`, the patch table and the version `2.0.0-dev.1`. `tests/payload-coverage.test.ts` walks the TypeScript sources from the three modules the shims import and fails if any reachable module is missing, so it runs without a build. The reviewer answered: ship the engine as plain modules and bundle only the CLI, so `npm run cli:build` writes `dist/bin/orchestra-lib.cjs`, the payload carries it beside `orchestra-lib.cmd`, and `tests/payload-coverage.test.ts` fails when either is missing.
- [ ] T017 [US9] The marker records `ui: 2` and the applied patch ids. `ui: 2` only becomes a true claim once the phase 5 components are in, so it is revisited in `038-composer-orchestra`.

## Verification

- [x] T018 Record in [progress.md](progress.md) what ran here and what the owner must run: the real interface build on Windows (`--t3 0.1.16`) and an install over 1.1.0.
- The composer work (phase 5: the switch, the dialog, the first-send start, the live panel, the step notices, rows P3 to P12) moved to `038-composer-orchestra` on its own branch and PR by the owner's split decision.
