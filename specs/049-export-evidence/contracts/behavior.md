# ExportPreview contract · 049-export-evidence

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13b. It does not assert a public T3 API. The authoritative rule for `ExportPreview.manifestDigest` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the selected run has private paths, synthetic tokens and attachments | I preview and confirm the redacted export | the manifest matches the exported bytes and contains only approved relative references |
| US2 | a selected report changes after preview or I cancel | the export would write its destination | no unapproved bundle is created and a new preview is required |

**US3 · Export collision** — A destination that appears after confirmation must never be overwritten silently. Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

**Inputs** — runId, selectedIds, sourceDigests, redactions, manifestDigest, targetRef. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/export-run.ts` owns the central operation. `src/presentation/run/ExportPreview.tsx` completes the boundary. Show included and excluded items, reasons and destination. Test synthetic secrets, changed bytes, cancellation, duplicate paths and insufficient disk space. Open the result offline.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
