# Defect contract · 019-validate-defects

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05b. It does not assert a public T3 API. The authoritative rule for `Defect.decision` is in the data model.

| Case | Precondition                                                                         | Action                                                                      | Expected observation                                                                      |
| ---- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| US1  | Functional and UI identify one stale save and Regression identifies a baseline issue | Staff validates the stale save and rejects the baseline issue with evidence | one required defect references both reproductions and the rejection retains its rationale |
| US2  | two possible matches disagree or a defect has no decision                            | Staff submits the batch                                                     | the ambiguous items stay unresolved and completion is blocked                             |

**US3 · Reproduction lineage** — A valid low-impact defect must return to planning. A similar title alone must never merge two distinct reproductions. Compare matching titles on different criteria and two titles for one verified reproduction. Retain all three original references and the correct number of canonical issues.

**Inputs** — canonicalId, sourceAliases, criterionId, head, reproduction, decision, rationale, evidence. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/defect-decisions.ts` owns the central operation. `src/application/record-defects.ts` completes the boundary. Save aliases and dispositions against the joined group atomically. Preserve distinct charged correction IDs when identities merge and carry required reproductions into rechecks.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
