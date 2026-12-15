# 037 · Install several orchestrations, seed the library and publish it to the interface

**Feature branch** `037-install-orchestrations` · 2.0 phase 4 · [2.0 plan](../../docs/ORCHESTRA_2_PLAN.md) · 2026-12-15 · Draft for review

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As the owner of a T3 Code installation, I want the installer to register the generic `orchestra` workflow next to the Full Team one, to seed the orchestration library on first install and to publish it where the interface reads it, so that an upgrade from 1.1.0 keeps my request files, keeps runs already in flight working, and leaves me with a library the interface can list.

## Scope

Phase 4 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md), section 8, as one spec, one branch and one PR. It changes the installer, the npm payload and the interface build script. It depends on phase 3 (`orchestra`), so the branch is based on `036-generic-engine` until that PR merges.

## Exclusions

- No composer, panel or notice code. Those are phase 5.
- No Settings page and no designer. Those are phases 6 and 7. The `orchestra-save` workflow is installed in phase 7, when it exists.
- No change to the version 1 team contract.
- The interface patches cannot be compiled in this environment: the T3 Code web build is killed for lack of memory here. The patch table is fixture-tested; the real build is listed as what the owner must run before merge.

## User scenarios and testing

### US1 · Three workflow files, one registration

**Independent test** — Install into a temporary host, then assert that `orchestra.ts` and `orchestra-full-team.ts` both exist, both carry the same registration marker, and `registrations()` reports one active registration. A file that differs from its generated shim is reported as foreign.

### US2 · A foreign workflow file blocks the install

**Independent test** — Write a hand-written `orchestra.ts`, then install. Assert the install is refused and names that file.

### US3 · An upgrade from 1.1.0 keeps the request files

**Independent test** — Build a 1.1.0 fixture host (only `orchestra-full-team.ts`, equal to the 1.1.0 shim, with request files present), then install 2.0. Assert the requests are untouched, the new shim is added and the library is seeded exactly once.

### US4 · A partial 2.0 layout is refused

**Independent test** — Delete one of the two workflow files, then install. Assert the install is refused and names the layout.

### US5 · A pre-release version installs and upgrades

**Independent test** — Install `2.0.0-dev.1`, then `2.0.0-dev.2`. Assert both are accepted and the second replaces the first without `payload-mismatch`.

### US6 · The snapshot ignores our own workflow files

**Independent test** — Snapshot a host with all our files present. Assert no `T3/workflows/orchestra*` entry is reported, so `host-changed` cannot fire.

### US7 · Uninstall removes every owned file and refuses while a run is active

**Independent test** — Uninstall with all three files present, then with a changed file. Assert every owned file is removed, and that a changed file is left and named. Assert `workers()` sees runs of every owned workflow name.

### US8 · The library is seeded and published

**Independent test** — Install into an empty library and assert one starter entry; install again and assert nothing is added. Assert the published `interface/<host>/orchestra/library.json` validates against the snapshot schema.

### US9 · The interface patch table is idempotent

**Independent test** — Run the patch table over fixture copies of the v0.1.16 files. Assert every patch applies once, a second run changes nothing, and a missing anchor stops with its patch number.
