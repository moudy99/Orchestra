# Inspect history contract · 030-inspect-history

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13a–W13b. It does not assert a public T3 API. The authoritative rules for `ReportView.availability`, `HistoryPage.nextCursor` and `RestartChoice.mode` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a plan and two evaluations exist in different visits | I follow a link from the final report | the correct evaluation shows its role, revision, input links and verified identity |
| US2 | a file is replaced, removed or contains an unsafe link | I open it after access changed | no external action runs and missing, changed or denied evidence is clearly distinguished |
| US4 | two runs share a timestamp and the team is renamed then archived | I paginate, open an older run and navigate Back | both runs remain reachable once with pinned names and the prior filters restored |
| US5 | the project is detached or access is revoked during pagination | I open an old bookmark | the unavailable state is visible and no other project’s results are shown |
| US7 | a completed run references revision 2 and the library now holds revision 4 | I choose rerun from snapshot and confirm a new baseline | one linked run uses revision 2 with fresh consent and the original remains immutable |
| US8 | a historical permission was revoked or a write remains uncertain | I choose retry or rerun | the affected option is blocked with a reason and no grant is reused |

**US3 · Loss of access** — FR-004. Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.

**US6 · Pagination consistency** — FR-008. Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

**US9 · A deliberate new start** — FR-012. Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

**Inputs** — The record fields in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/presentation/run/ReportView.tsx` owns ReportView and `tests/support/report-fixtures.ts` completes its boundary. `src/presentation/run/HistoryView.tsx` owns HistoryPage and `tests/support/history-fixtures.ts` completes its boundary. `src/application/restart.ts` owns RestartChoice and `src/presentation/run/RestartDialog.tsx` completes its boundary.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
