# Design · The run keeps every agent's output

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `src/adapters/t3/kinds/common.ts` · `issueDetails` collects findings, bugs and decisions from the run's reports, tester reports included, and merges them by ID. `acceptedIssues` gives the pending issues as JSON, or nothing on a first pass so the brief still says "(none)".
- `design.ts`, `change.ts` · "Accepted issues to correct" uses `acceptedIssues`.
- `tests.ts` · each tester report keeps its bugs with their owned IDs.
- `validate.ts` · the ruling question's body lists each inconclusive bug with its content and the validator's rationale.
- `src/adapters/t3/orchestra.ts` · `settle` sums the minutes of every attempt. `verdict` decides between moving on and retrying, `limitOf` stops a retry at the run time limit or at the fifth attempt.
- `src/adapters/conductor/shape.ts` · `jsonObjects` finds each top-level object by matching braces outside strings and parses it, retrying with control characters in strings escaped. `extractJson` keeps returning the last one. `judge.ts` takes the last object that matches the shape.
- `src/adapters/conductor/publish.ts` · `taskPath` is the one rule for a task file's path. A published run also gets `<ticket>.steps.json` with each agent step's task and result, rebuilt with the run's view and removed with it.
- `extension/interface/orchestra/runs.ts` · `parseStepDetail`, `resultFields`. `OrchestraRunDetails.tsx` · an agent step expands to its result, field by field, and its task, fetched when opened. Older runs without the file fall back to the text they kept.
- `tests/run-fidelity.test.ts`, one case in `tests/conduct-thread.test.ts`.
- `scripts/payload-sources.ts` · version 3.3.0.
