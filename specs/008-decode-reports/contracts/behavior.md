# Report contract · 008-decode-reports

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W02b. It does not assert a public T3 API. The authoritative rule for `Report.kind` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a complete review on H1 with an explicit empty findings list | the report is submitted | one empty review is accepted and remains distinguishable from no report |
| US2 | two results share an issue ID or a score is text | the batch is submitted | the offending field is identified and zero results from that batch advance |

**US3 · Every report variant** — An empty review must be explicit. A missing findings collection cannot be read as clearance. Exercise all eight kinds against a valid instance, an unknown property, a missing required field and a nonmatching version. Assert field paths and no partial acceptance.

**Inputs** — kind, schemaVersion, assignmentId, attemptId, head, parentDigests, payload. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/evidence.ts` owns the central operation. `src/adapters/contracts/report-errors.ts` completes the boundary. Map rejected paths to stable safe diagnostics. Exercise one positive sample and malformed variant per kind, including an unknown version. Keep v1 replay events on their own decoder.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
