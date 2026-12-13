# CompiledGraph contract · 035-compile-graph

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W10b. It does not assert a public T3 API. The authoritative rule for `CompiledGraph.repeats` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a graph has approval, a review return with a finite budget and an exact tester join | I validate it | one deterministic route exists for every declared outcome and all successful paths include the required gates |
| US2 | a return bypasses its counter, an input exists on only one branch or two writers overlap | I validate the graph | publication fails and identifies each affected node, port or edge |

**US3 · Counter bypass** — A loop with two ways back must be rejected when only one return consumes an allowance. Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

**Inputs** — entryId, nodes, ports, bindings, conditions, joins, repeats, budgets, sourceMap. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/graph-safety.ts` owns the central operation. `src/application/compile-workflow.ts` completes the boundary. Emit stable node and port maps with original diagnostic pointers. Compare starter execution against v1 for correction, clear, exhausted and cancelled outcomes. Refuse executable expressions.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
