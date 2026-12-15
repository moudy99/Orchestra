# Library, snapshot and document contract · 035-orchestration-library

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the boundary the later phases build on. It asserts nothing about a T3 Code API. The authoritative shapes are in the [data model](../data-model.md) and the schemas in `src/adapters/contracts/library.ts`.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | no library file exists | I read the library and save an orchestration under a proposed id | the read is empty and the listing shows one entry with that id |
| US2 | one entry at revision 1 | two saves both expect parent 1 | the first publishes revision 2 and the second is refused as `stale-parent` with the changed elements |
| US3 | `data/orchestrations` is a link, or `library.json` is a link | I read the library | both are refused and nothing is written |
| US4 | a stored digest no longer matches its document | I list and show the workflow | the entry is `damaged` and `show --runnable` refuses it |
| US5 | a document returns without a counter, cannot reach completion, or skips approval | I run `check` | each fault is named with its path and nothing is saved |
| US6 | a prompt contains an API-key-like string | I run `check` | `credential-material` is reported and the string is not repeated |
| US7 | one built interface folder, one bare folder and one missing folder | the library changes | only the built folder receives `orchestra/library.json`, which validates against its schema |
| US8 | the file is over 1 MiB, the path is relative, or the file is missing | I run `check` | each is refused with its own reason |
| US9 | the library is empty | I seed twice | one entry, revision 1, and no difference from the version 1 template |
| US10 | the starter compiles | I compile it with `follow-thread`, `always` and no policy | the first digest differs, the last two match |
| US11 | the score step has a threshold | I remove it, raise it, or place one on a review step | the digest holds, the digest changes, and `invalid-setting` |
| US12 | a route has a `task` step with a counted return | I remove the counter, or set a writer on the step | `uncounted-return`, and `invalid-permission` |
| US13 | a route reaches approval without a requirements step | I compile it | `missing-requirements` on the approval step |
| US14 | a slot carries `instanceId` and `model`, or `provider` | I decode the document | the first decodes and the second is refused at `/modelSlots/<slot>` |
| US15 | a `task` report is well formed | I decode it, then add an extra field | the report round-trips and the extra field is refused at `payload` |

**Quarantine and the snapshot** — A workflow whose current revision no longer matches its digest still appears in the snapshot with `damaged: true`. A workflow whose document no longer decodes at all is left out of the snapshot, because there is no agent or route to project; `orchestra-lib list` still shows it as damaged.

**Refusals** — Every refusal carries `reason` and, where it applies, `diagnostics` with a JSON pointer and a message. No refusal echoes the input. A usage error is exit code 2; a refusal is exit code 1; success is 0.

**Owners** — `src/domain/revision.ts` owns the document shape, `src/adapters/contracts/workflow.ts` decodes it, `src/domain/graph.ts` and `src/domain/graph-safety.ts` judge it, `src/adapters/library/*` owns the disk, `src/application/library-snapshot.ts` owns the projection and `src/application/library.ts` owns the use cases.

**Replay** — Reading the library twice returns the same index and writes nothing. A repeated save from the same parent returns the recorded revision. A publish that loses a write decides again on fresh state and refuses rather than overwriting.

**Unverified here** — The interface reading `library.json` from its own origin in a running app. Spike S1 settles it by source inspection; phase 5 observes it.
