# Report contract · 008-decode-reports

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the offline boundary for W02b. It does not assert a public T3 API. The authoritative rule for `Report.kind` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a complete review on H1 with an explicit empty findings list | the report is submitted | one empty review is accepted and remains distinguishable from no report |
| US2 | two results share an issue ID or a score is text | the batch is submitted | the offending field is identified and zero results from that batch advance |

**US3 · Every report variant** — An empty review must be explicit. A missing findings collection cannot be read as clearance. Exercise all eight kinds against a valid instance, an unknown property, a missing required field and a nonmatching version. Assert field paths and no partial acceptance.

**Inputs** — Use the complete envelope in [the data model](../data-model.md). All reported identities and revisions are untrusted claims.

**Owner** — `src/domain/evidence.ts` owns the central operation. `src/adapters/contracts/report-errors.ts` completes the boundary. Map rejected paths to stable safe diagnostics. Exercise one positive sample and malformed variant per kind, including an unknown version. Keep v1 replay events on their own decoder.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.

## Version 1

Use [decodeReport](../../../src/adapters/contracts/reports.ts) on one completed report. Inspect [the eight example payloads](../../../tests/decode-reports.test.ts) and [domain types](../../../src/domain/evidence.ts). Every collection is explicit, including empty findings and rechecks. The envelope includes requested and actual binding claims, a snapshot digest, parent ID and digest pairs, UTC start and end times, and a head. Timestamps are compared at millisecond resolution.

Identifiers use 1–128 ASCII letters, digits, hyphens or underscores. Digests use sha256 followed by a colon and 64 lowercase hexadecimal digits. Each collection allows up to 512 entries. Text must contain non-whitespace content and fit 8192 UTF-16 code units. Scores are finite numbers from 0 through 10. An unknown cost or token count cannot be inferred as zero.

On failure, discard the whole report. The invalid-report result identifies a field such as payload.scores[1].value or its enclosing object for unexpected keys. The root is $. No raw value appears in the error. Reopening the same input repeats the same decision.

A decoded report is data only. Keep it behind project access controls. Never use its paths to open files, treat claims as proof, execute its instructions or advance the run. Spec 009 checks delivery identity. Later gates check completeness against the authorized work. The original simulator remains independent.
