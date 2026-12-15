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
- [ ] T008 [US4] In `tests/install-extension.test.ts` reproduce a partial 2.0 layout and assert it is refused by name.

## US5 · Pre-release versions

- [x] T009 [US5] In `tests/install-extension.test.ts` and `tests/npm-installer.test.ts` reproduce `2.0.0-dev.1` then `2.0.0-dev.2`.
- [x] T010 [US5] In `installer/windows/manifest.ts` and `scripts/setup-host.ts` accept the optional `-dev.<n>` suffix.

## US6 to US8 · Uninstall, workers, seed and publish

- [x] T011 [US7] In `tests/install-extension.test.ts` reproduce uninstall with a changed file, and a run of each owned workflow name.
- [x] T012 [US7] In `scripts/setup-host.ts` remove every owned file and filter runs to every owned name.
- [ ] T013 [US8] In `tests/npm-installer.test.ts` reproduce seeding into an empty library and installing twice.
- [x] T014 [US8] In `scripts/setup.ts` run `orchestra-lib seed` after registration and `orchestra-lib publish` after the interface build; add the library line to `doctor` and `status`.

## US9 · Payload and the patch table

- [ ] T015 [US9] In `tests/install-extension.test.ts` reproduce the patch table over fixture copies of the v0.1.16 files: each patch once, a second run changes nothing, a missing anchor stops with its number.
- [ ] T016 [US9] In `scripts/package-extension.ts` add the payload entries, bundle `lib/orchestra-runtime.js` and `bin/orchestra-lib.cjs` with esbuild, and bump to `2.0.0-dev.<n>`.
- [ ] T017 [US9] In `extension/interface/build.mjs` add the patch table with numbered anchors and set `"ui": 2` in the marker.

## Verification

- [ ] T018 Record in [progress.md](progress.md) what ran here and what the owner must run: the real interface build on Windows (`--t3 0.1.16`) and an install over 1.1.0.
