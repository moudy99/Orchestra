# Binding contract · 022-bind-roles

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W06a. It does not assert a public T3 API. The authoritative rule for `Binding.skillDigests` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | Staff has different assignments for scoring and validation | the owner selects separate models and ordered skills | each assignment displays its own effective model, prompt source and allowed tools |
| US2 | the host cannot deliver the system prompt or a skill requests a forbidden tool | the role is checked | the unmet capability is visible and no project context is sent |

**US3 · Step isolation** — Changing the validation assignment must not change the scoring assignment or grant either of them additional tools. Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

**Inputs** — roleId, assignmentId, promptDigest, skillDigests, instanceId, model, options, grantId. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/binding.ts` owns the central operation. `src/application/preflight.ts` completes the boundary. Resolve versioned AGENT.md, SYSTEM.md and scoped skill bytes from the approved library. Freeze effective digests and show grants before dispatch. Recheck revocation before every send.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
