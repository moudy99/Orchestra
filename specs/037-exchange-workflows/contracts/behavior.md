# PortableTeam contract · 037-exchange-workflows

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11a. It does not assert a public T3 API. The authoritative rule for `PortableTeam.assets` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a published team includes custom roles, ordered skills and two fallback models | I export and import it into a different project | the draft retains the graph and asset digests while local provider access needs rebinding |
| US2 | a package has an unknown version, redirected asset or hidden grant | I open the import preview | the invalid field is identified and no existing workflow changes |

**US3 · Portability without authority** — Importing an identical package twice must not silently replace an existing workflow or reuse its tool grants. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

**Inputs** — schemaVersion, workflow, assets, assetDigests, roleDefaults, requiredCapabilities. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/exchange-workflow.ts` owns the central operation. `src/presentation/designer/ImportPreview.tsx` completes the boundary. Show differences, missing bindings, requested capabilities and name collisions. Confirm explicitly. Cancel leaves the library unchanged. Verify exported bytes against a synthetic secret sentinel.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
