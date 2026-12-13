# ReportView contract · 046-inspect-artifacts

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13a. It does not assert a public T3 API. The authoritative rule for `ReportView.availability` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a plan and two evaluations exist in different visits | I follow a link from the final report | the correct evaluation shows its role, revision, input links and verified identity |
| US2 | a file is replaced, removed or contains an unsafe link | I open it after access changed | no external action runs and missing, changed or denied evidence is clearly distinguished |

**US3 · Loss of access** — A revoked reader must not continue seeing content from a previously authorized report when reloading or switching projects. Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.

**Inputs** — projectId, runId, artifactId, producerId, parentIds, head, digest, availability. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/run/ReportView.tsx` owns the central operation. `tests/support/report-fixtures.ts` completes the boundary. Substitute a parent, tamper with the final report, revoke membership during a read and include hostile links. Verify no stale content remains visible and the journal stays unchanged.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
