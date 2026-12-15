# Implementation plan · Durable orchestration library and the document additions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Data](data-model.md) · [Contract](contracts/behavior.md)

## Summary and dependencies

2.0 phases 1 and 2 · 2026-12-15. **Predecessor** — 030-inspect-history, which owns `src/application/library.ts` and its in-memory store. Nothing else is unmerged.

The plan in [docs/ORCHESTRA_2_PLAN.md](../../docs/ORCHESTRA_2_PLAN.md) section 8 is the design. This page records only where the implementation had to choose, and the sequence.

## Technical context

Strict TypeScript with erasable syntax and explicit `.ts` imports. Zod at the adapter boundary, pure rules in the domain, one use-case owner per durable change. No network, no T3 Code, no paid model: the tests use temporary folders. `src/adapters/library` is the only place that touches the disk, and `tests/architecture.test.ts` keeps it there.

## Sequence

1. **The document first.** `policy`, `settings.fixAbove`, the `task` kind, the requirements gate and the concrete slot all change the frozen revision, so they land before the store that stores revisions. `src/domain/revision.ts` owns the shape, `src/adapters/contracts/workflow.ts` decodes it, `src/domain/graph.ts` and `src/domain/graph-safety.ts` judge it, and `src/adapters/migrate-team.ts` writes it.
2. **The index contract.** `src/adapters/contracts/library.ts` decodes the stored index, re-decodes each document and recompiles it, and quarantines a workflow whose digest no longer matches. The snapshot schema lives beside it so phase 5 mirrors one file.
3. **The store.** `src/adapters/library/io.ts` is the narrow file port plus the link walk, `file-store.ts` is the store, `lock.ts` is the lease, `publish.ts` writes the snapshot. The application `LibraryIndex` gained `damaged` and `LibraryEntry` gained `updatedAt`, so a snapshot can tell the truth about both.
4. **The projection.** `src/application/library-snapshot.ts` is pure: index in, snapshot out, no file and no clock of its own.
5. **The CLI.** `src/adapters/library/cli.ts` parses arguments, validates ids and names, and dispatches. `extension/bin/orchestra-lib.ts` is the thin entry that resolves `%LOCALAPPDATA%` and the starter document; `extension/orchestra-lib.cmd` sets the starter path and runs it.
6. **The starter artifact.** `scripts/build-team.ts` also writes `templates/full-team.v2.json` with its `--check` guard, so `seed` has a document to install without a template folder.

## Decisions

| Decision | Why |
| --- | --- |
| The named-pipe lease is re-implemented in `src/adapters/library/lock.ts` instead of imported from `scripts/setup-host.ts` | `scripts` is not a layer an adapter may import, and the architecture test enforces it. The mechanism, the name shape and the operating system's release on exit are identical |
| `node:net` and `node:os` join the adapter allowlist | The lease is a socket. Nothing else in the adapters uses them |
| A score review freezes with its effective threshold, so an absent `settings` and `fixAbove: 5` share one digest | Two documents that behave the same must have one execution identity. A different threshold is still a different digest |
| The `task` report keeps `head` on the envelope rather than in the payload | Every report in this repository carries `head` on the envelope. The plan's `head?` is satisfied by that, and a task cannot write, so its head is the run's head |
| `task` is head-bound for input freshness | Its report may carry a head, so a consumer of it must not accept one that a later commit outdated. The plan says a task report behaves "like the others" |
| Damage is computed on read and never stored | A stored flag can itself be stale. The index records only what was written; the reader decides what still compiles |
| `readRevision` returns nothing for a damaged workflow, while `show` still displays it | No use case may act on a damaged revision, but a person must be able to see what is wrong |
| `orchestra-lib models` prints the library's own slots and bindings | There is no model catalog in this repository, and inventing one would be worse than saying where the real choices come from (the interface, phase 7) |
| `propose` writes the proposal file and calls an optional `startSave` hook | Starting the `orchestra-save` workflow is phase 7. The file half is phase 1, so the hook is where phase 7 lands without changing this code |
| The version 1 slot `{ provider, model }` converts to `{ instanceId: provider, model }` | The provider name is the closest thing version 1 has to an instance id, and the comparison with version 1 converts both sides so equivalence stays meaningful |

## Open questions

- Phase 0's S1 result decides whether the interface reads `library.json` from its own origin or needs the fallback. Phase 1 writes the file either way; the read is unverified until the owner runs the spike.
- Whether the interface needs skill *text* as well as skill ids in the snapshot. Phase 1 publishes ids and the prompt text; phase 5 can extend the schema by one field if the designer needs the bodies.
