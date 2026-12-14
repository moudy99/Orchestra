# ExportPreview, RemovalIntent and PackageManifest contract · 031-records-and-install

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13b and W14a. It does not assert a public T3 API. The authoritative rules for `ExportPreview.manifestDigest`, `RemovalIntent.exclusiveIds` and `PackageManifest.ownedPaths` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the selected run has private paths, synthetic tokens and attachments | I preview and confirm the redacted export | the manifest matches the exported bytes and contains only approved relative references |
| US2 | a selected report changes after preview or I cancel | the export would write its destination | no unapproved bundle is created and a new preview is required |
| US4 | an inactive run shares one artifact with an active run | I confirm removal of the inactive history | only its exclusive owned evidence is removed and the shared artifact still verifies |
| US5 | a selected run becomes active or a directory is redirected after preview | I confirm the old selection | cleanup stops before touching protected files and the changed inventory is shown |
| US7 | a supported clean Windows profile has existing chat history | I run the installer twice and restart T3 | one action appears, the original chat works and my sessions and updater stay intact |
| US8 | signature validation fails or the connected host pairing is unsupported | I attempt installation | no registration or T3 file changes occur and a compatibility report explains the stop |

**US3 · Export collision** — A destination that appears after confirmation must never be overwritten silently. Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

**US6 · Cleanup interruption** — Rerunning a partially completed removal must only finish the previously authorized inventory and preserve newly shared evidence. Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

**US9 · Interrupted registration** — A repeated installer run must reconcile a previously registered action before attempting a second registration. Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/export-run.ts`, `src/application/remove-history.ts` and `installer/windows/install.ts` own the central operations. `ExportPreview.tsx`, `RemovalPreview.tsx` and `verify.ts` complete each boundary as described in plan steps 3, 6 and 9.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
