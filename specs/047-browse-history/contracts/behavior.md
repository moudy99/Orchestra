# HistoryPage contract · 047-browse-history

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13b. It does not assert a public T3 API. The authoritative rule for `HistoryPage.nextCursor` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two runs share a timestamp and the team is renamed then archived | I paginate, open an older run and navigate Back | both runs remain reachable once with pinned names and the prior filters restored |
| US2 | the project is detached or access is revoked during pagination | I open an old bookmark | the unavailable state is visible and no other project’s results are shown |

**US3 · Pagination consistency** — Repeated navigation during a simultaneous run update must not expose duplicate or missing historical entries within one listing. Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

**Inputs** — projectId, filterDigest, snapshotSequence, lastUpdated, runId, items, nextCursor. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/run/HistoryView.tsx` owns the central operation. `tests/support/history-fixtures.ts` completes the boundary. Rebuild a discarded index, interleave updates between pages, exercise timestamp ties and revoke access. Compare pinned display values after rename and archive.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
