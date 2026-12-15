# 035 · Durable orchestration library and the document additions

**Feature branch** `035-orchestration-library` · 2.0 phases 1 and 2 · [2.0 plan](../../docs/ORCHESTRA_2_PLAN.md) · 2026-12-15 · Draft for review

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Data](data-model.md) · [Contract](contracts/behavior.md)

As the owner of a T3 Code installation, I want my orchestrations to be durable files that an agent can check and save, that the workflow can read and that the interface can list, and I want the document itself to carry the approval policy, the score threshold, a generic task step and a concrete model for each agent, so that later phases can run any orchestration I build.

## Scope

Phase 1 and phase 2 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md), section 8, as one spec, one branch and one PR. The plan is the specification; this file states the outcomes and the exclusions, and `tasks.md` maps every requirement to the test that proves it.

## Exclusions

- No live T3 Code workflow, no composer surface, no Settings page and no designer. Those are phases 3 to 7.
- No installer or packaging change. `lib/full-team.v2.json` is produced here as a build output; shipping it in the payload is phase 4.
- No change to the version 1 team contract (`parseTeam`, `templates/full-team.json`).
- The phase 0 spike (S1 to S4) needs the owner's T3 Code and real agent turns. Its table was first recorded as **not observed**, then completed under T037: S3 observed, S1, S2 and S4 by source inspection.

## User scenarios and testing

### US1 · A saved orchestration is durable (P1)

**Why first** — Everything later reads this file. Without it, nothing outlives a process.

**Independent test** — Read a library that does not exist, save an orchestration through the save use case, then list it. Assert one entry with the proposed id.

### US2 · Two writers cannot both win (P1)

**Independent test** — Publish twice from the same parent revision. Assert the first succeeds, the second is refused as `stale-parent` and names the changed elements.

### US3 · A redirected library is refused (P1)

**Independent test** — Point the library folder at another folder, then link `library.json` itself. Assert both are refused.

### US4 · A revision that changed on disk is quarantined (P1)

**Independent test** — Rewrite a stored digest, then list and show. Assert the entry is `damaged` and `show --runnable` refuses it.

### US5 · A graph fault is named before anything is saved (P1)

**Independent test** — `check` an uncounted return, a step that cannot reach completion and a route that skips approval. Assert one diagnostic per fault with its path.

### US6 · Credential-like text is refused (P1)

**Independent test** — Append an API-key-like string to a prompt and `check`. Assert `credential-material` and that the output never repeats the string.

### US7 · The interface receives a validated snapshot (P1)

**Independent test** — Publish into a built interface folder, an unbuilt folder and a missing folder. Assert only the built folder receives `orchestra/library.json`, and that it validates against its schema.

### US8 · Inputs at the boundary are bounded (P1)

**Independent test** — `check` a file over 1 MiB, a relative path and a missing file. Assert each is refused with its own reason.

### US9 · Seeding the starter is idempotent and equivalent (P1)

**Independent test** — Seed twice, then compare the stored document with the version 1 template through `compareWithV1`. Assert no differences and one entry.

### US10 · The approval policy is part of the execution identity (P1)

**Independent test** — Compile the starter with `follow-thread`, with `always` and with no policy at all. Assert the first digest differs and the last two match.

### US11 · The score threshold is per step and defaults to five (P1)

**Independent test** — Remove the threshold, raise it, and place one on a review step. Assert the first keeps the digest, the second changes it and the third is refused as `invalid-setting`.

### US12 · Any agent can run a task step with a counted loop (P1)

**Independent test** — Compile `requirements → human → task(fix↺ budget) → summarize`. Assert the counter and its limit; then remove the counter and set the role to a writer. Assert `uncounted-return` and `invalid-permission`.

### US13 · Approval needs requirements on every path (P1)

**Independent test** — Remove the requirements step from the starter and compile. Assert `missing-requirements` on the approval step.

### US14 · A model slot names a concrete instance (P1)

**Independent test** — Decode a document whose slot carries `instanceId`, `model` and `options`, and one that carries `provider`. Assert the first decodes and the second is refused.

### US15 · A task report decodes like the others (P1)

**Independent test** — Decode a `task` report and reject one with an extra field. Assert the round trip and the refusal path.

## Functional requirements

- **FR-001** · The library is one index file per user with entries and revisions, read and replaced through a `LibraryStore`, and a missing file reads as an empty index.
- **FR-002** · A replace compares the stored version with the expected one, and a mismatch refuses the write instead of overwriting it.
- **FR-003** · Every library and interface path is walked from its root and refused when any component is a link.
- **FR-004** · The index is refused above 8 MiB and each document above 1 MiB.
- **FR-005** · A revision is re-decoded and recompiled on read, and a workflow whose current revision fails either is listed as `damaged` and is not runnable.
- **FR-006** · The library is written only by seeding, the reversible lifecycle commands and the save workflow; every change republishes the snapshot under the same lock.
- **FR-007** · `orchestra-lib` answers JSON on stdout with exit code 0, 1 for a refusal carrying `reason` and diagnostics, and 2 for a usage error.
- **FR-008** · `check` reads only an absolute, regular, unlinked file of at most 1 MiB, decodes it, compiles it and scans prompts, skills, names and labels for credentials.
- **FR-009** · The published snapshot carries names, revisions, damage, the approval policy, agents with their resolved model, the route with its repeat limits, the limits and the budgets, and it validates against its own schema.
- **FR-010** · The snapshot is written only into folders that carry `orchestra-interface.json`.
- **FR-011** · The document carries `policy: { approval }`, defaulting to `always`, and the policy is part of the execution digest.
- **FR-012** · A node may carry `settings.fixAbove` only when it is a `score-review` step, and the effective threshold is five when it is absent.
- **FR-013** · `task` is a step kind with one read-only agent, outcomes `done` and `fix`, and a `task` report.
- **FR-014** · Every path to an approval step passes a `requirements` step.
- **FR-015** · A model slot is `{ instanceId, model, options? }` or null, and the version 1 authoring slot converts on migration.
- **FR-016** · Seeding installs the starter only through `installStarter`, which replays instead of duplicating.

## Success criteria

- **SC-001** · `npm run check` passes for the code this spec adds, and every test it adds passes. The two pre-existing git worktree suites are recorded separately in [progress.md](progress.md).
- **SC-002** · Every refusal names its reason and its path, and no refusal echoes the input.
- **SC-003** · The starter still matches version 1 through `compareWithV1`, with `fixAbove: 5` on the score step.
- **SC-004** · The library adapter imports no `node:child_process`, and `tests/architecture.test.ts` still holds.
- **SC-005** · The published snapshot is the same file shape the interface decodes in phase 5.

## Risks

| Risk | Mitigation |
| --- | --- |
| A library file edited by hand is trusted | Every read recompiles and compares the digest, and a mismatch quarantines the workflow |
| Two Orchestra processes write at once | The named-pipe lease plus the version compare-and-set |
| A redirected folder is written through | Every path component is checked for a link before a read or a write |
| The snapshot leaks prompt text into a place the interface shows to others | The interface file is local to the built app and the save path refuses credentials |
| Phase 3 depends on a shape that drifts | `librarySnapshotSchema` and the compiler's own diagnostics are the contract, and both are tested here |
