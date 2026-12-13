# Workspace contract · 029-isolate-workspace

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W08a. It does not assert a public T3 API. The authoritative rule for `Workspace.leaseToken` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the original project contains an unrelated dirty file | an approved plan requests an isolated workspace at H0 | one owned workspace opens at H0 and the original file remains byte-identical |
| US2 | a second run requests the same writable location or the parent moves | the writer attempts to claim access | the competing write is refused and existing work is preserved |

**US3 · Workspace identity** — Two paths leading to the same writable workspace must not grant two independent write leases. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

**Inputs** — repositoryKey, runId, workspaceId, expectedParent, allowedPaths, leaseToken, owner. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/prepare-workspace.ts` owns the central operation. `src/adapters/git/workspace.ts` completes the boundary. Inspect the registry on lost acknowledgement. Adopt a uniquely matching owned workspace or stop. Recheck before releasing and never delete a dirty or unowned directory.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
