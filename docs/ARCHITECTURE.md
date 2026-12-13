# Clean Architecture in Orchestra

This guide describes the present code. The [implementation blueprint](IMPLEMENTATION.md) specifies the target modules, dependency rules, adapter choices and rollout. Use the [coding guidelines](implementation/coding.md) for examples and review criteria.

The inner code answers one question at a time. Can this result advance the workflow? Which issue needs a fix? Is another model eligible? The answers must be testable on a machine with no T3 installation.

```mermaid
flowchart LR
  CLI[Demo or host entrypoint] --> AD[Adapters]
  CLI --> APP[Application]
  AD --> APP
  AD --> DOM[Domain]
  APP --> DOM
```

Arrows show permitted source dependencies. A running application can call an external capability through an inward-owned function passed to it at startup.

| Location | Responsibility | What belongs elsewhere |
| --- | --- | --- |
| [Domain](../src/domain) | Workflow invariants, role assignments, revision checks, model selection and review decisions | Files, UI, clocks, Zod, database and provider SDKs |
| [Application](../src/application) | Order events, apply a decision, enforce budgets and produce run outcomes | Provider wire formats, React state, SQL and HTTP |
| [Adapters](../src/adapters) | Decode template JSON and simulated events. Translate between external and internal representations | Scoring and business policy |
| [Composition root](../src/simulate.ts) | Connect validated inputs and replay for the offline example | New policy and global mutable state |
| [Scripts](../scripts) | Command-line output, example data and contributor utilities | Production workflow state |

## Follow one decision

1. `scripts/example.ts` supplies a review finding R1 and a staff score of 8 for revision a.
2. `src/adapters/events.ts` ensures the score is numeric and between 0 and 10.
3. `src/application/replay.ts` checks that scoring is the expected step within its budget.
4. `src/domain/decisions.ts` checks head and exact issue coverage, then returns the fix outcome. A separate table in `src/domain/team.ts` protects the built-in workflow from routes that skip review.
5. The use case follows the validated fix edge back to planning. The CLI prints the recorded trace. Neither domain nor application imports T3.

## Make the next integration small

Start with a single host operation and a fixture that implements it. Define an application-owned function input only where the application calls out, for example to start a step or save an event. A T3 adapter may translate a host message into a plain result. The entrypoint supplies the implementation. Avoid a base class, service registry, empty package or generic provider hierarchy for a second host that does not exist yet.

The simulator has no persistent storage or background process. Select the durable authority in milestone 001. If T3 owns execution, use its checkpoints and derive Orchestra run views from recorded events. If that cannot preserve the required contracts, explicitly decide on a local service before implementing a second scheduler. Never let both own retries.

## Quality checks

- Prefer focused functions, meaningful names, strict TypeScript and explicit event variants. Generalize only when a repeated rule or an external boundary is visible.
- Fail closed on ambiguous evidence. Pass time and IDs as data. Keep provider credentials out of domain values, traces and templates.
- [Architecture tests](../tests/architecture.test.ts) inspect source imports for all three layers. They also check type-only imports, exports and literal dynamic module calls. Adapters currently allow Zod and template JSON. Update the permitted dependencies narrowly when adding a real adapter.
- Run `npm run format` and `npm run check`. A green dependency check cannot prove good design. Inspect whether the rule lives at the correct level and whether a new developer can trace it.
