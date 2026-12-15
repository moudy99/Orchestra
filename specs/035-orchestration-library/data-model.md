# Records · Durable orchestration library and the document additions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Contract](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| `LibraryIndex` | `version`, `entries[]`, `revisions[]`, and, computed on read, `quarantined[]`, `broken[]`, `damaged[]` and `recovered` |
| `LibraryIndex.version` | Monotonic counter. A replace succeeds only when the stored value equals the expected one |
| `LibraryEntry` | `workflowId`, `name`, `normalizedName`, `currentRevision`, `archived`, `builtIn`, `updatedAt` |
| `StoredRevision` | `workflowId`, `revision`, `parent`, `name`, `executionDigest`, `document`, and the graph recompiled on read |
| `StoredRevision.executionDigest` | The frozen revision's digest, recomputed on every read and compared with the stored value |
| `quarantined` | Rows whose document no longer decodes or compiles, kept exactly as they were read and written back unchanged |
| `broken` | Each `{workflowId, revision}` that fails to rebuild or no longer matches its digest, current or older |
| `damaged` | Workflow ids whose current revision is in `broken` or has no row at all. An older broken revision does not make a workflow damaged |
| `recovered` | True when the index was read from `library.json.bak` because the main file would not decode |
| `LibrarySnapshot` | `schema: 1`, `generatedAt`, `orchestrations[]` — the projection the interface decodes |
| `SnapshotOrchestration` | `id`, `name`, `revision`, `archived`, `damaged`, `starter`, `updatedAt`, `approval`, `agents[]`, `route[]`, `limits`, `budgets` |
| `SnapshotAgent` | `role`, `name`, `permission`, `model` (the resolved slot binding or null), `prompt`, `skills[]` |
| `SnapshotNode` | `node`, `label`, `kind`, `agents[]`, optional `settings`, and `edges[]` with the counter and limit of each repeat |
| `WorkflowDocument.policy` | `{ approval: "always" \| "follow-thread" }`, defaulting to `always` at the decoder |
| `Node.settings.fixAbove` | Integer 0 to 10 on a `score-review` step only. Absent means 5, and the frozen revision records the effective value |
| `ModelBinding` | `{ instanceId, model, options? }` where each option is `{ id, value: string \| boolean }`, or null |
| `task` report | Envelope plus `payload: { outcome: "done" \| "fix", summary, findings[] }` |
| Proposal | `data/proposals/<sha256>.json`: `attempt`, `id`, `name`, `parent`, `thread`, `digest`, `document` |

**Invariants**

- One index file per user, written only by a temp file, a flush and a rename.
- No path is read or written when any component between its root and the target is a link.
- The index is refused above 8 MiB and a document above 1 MiB.
- A workflow in `damaged` is never returned by `readRevision`, and `show --runnable` refuses it.
- The execution digest covers the policy, the effective threshold, the concrete bindings and the ordered prompt and skill bytes. It excludes labels, names and layout.
- A snapshot is written only into a folder that carries `orchestra-interface.json`.

**Producers and consumers** — The document is produced by `migrateStarter`, the save workflow (phase 7) and the designer (phase 7). The store is consumed by the CLI, the published snapshot and, from phase 3, the engine's `host.library`. See the [contract](contracts/behavior.md).
