# Qualification contract · 056-qualify-release

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W15a. It does not assert a public T3 API. The authoritative rule for `Qualification.caseResults` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | an authorized disposable project and signed candidate are available | the pilot completes both correction paths, reconnects and removes Orchestra | the build pair has attributable evidence for every required outcome and a documented rollback |
| US2 | a required case lacks evidence or a destructive regression appears | the release decision is requested | the pairing stays unqualified and identifies the failing case and recovery owner |

**US3 · Version-specific verdicts** — Changing either host build or the signed candidate invalidates the prior compatibility decision for that combination. Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.

**Inputs** — candidateDigest, desktopBuild, serverBuild, owner, caseResults, evidenceRefs, limitations, decision. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `scripts/qualify-release.ts` owns the central operation. `docs/RELEASE_QUALIFICATION.md` completes the boundary. Record the signed candidate, verified install through uninstall trace, all residual limitations and the owner decision. Update docs/README.md. Keep live release blocked on any unproved required guarantee.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
