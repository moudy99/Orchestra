# WorkflowRevision contract · 034-version-workflows

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W10a. It does not assert a public T3 API. The authoritative rule for `WorkflowRevision.executionDigest` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the starter contains a Staff role used twice | I change only its validation assignment and move two nodes | the new revision reflects one model override and layout alone preserves execution identity |
| US2 | an imported revision has duplicate IDs, an unknown schema or a missing skill | I try to publish | the prior version remains runnable and the invalid element is identified |

**US3 · Meaningful revision identity** — A layout-only change must preserve behavior. Changing a prompt, ordered skill or return condition must produce a distinct execution identity. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

**Inputs** — workflowId, revision, parent, schemaVersion, roles, assignments, edges, assetDigests, executionDigest. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/revision.ts` owns the central operation. `src/adapters/migrate-team.ts` completes the boundary. Convert a copy of the bundled template to v2. Compare role inputs, bounds, routes and assignment outputs to v1. Reject unsafe path references and leave old revisions readable.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
