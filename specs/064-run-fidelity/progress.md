# Evidence · The run keeps every agent's output

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Task | Evidence |
| --- | --- | --- |
| 2026-12-18 | T001 | Engine probe with the starter Full Team before the change: `n-plan-2` and `n-implement-2` saw `accepted="R1"` and the ruling question's body was `### functional:BUG-1`. After: both see the finding's title, evidence, location, score and reason, `n-plan-1` still shows "(none)", and the body lists the bug's title, reproduction, evidence and the validator's rationale. |
| 2026-12-18 | T002 | The owner's 8 stored runs (34 agent steps): an analyst's 11,000 characters of requirements and 8 open questions were published as 6,000 characters and "8 open questions", and every reviewer step showed nothing. Task files average 10 KB, the largest 25 KB. |
| 2026-12-18 | T003 | Source inspection: `settle` passed only the last attempt's minutes to `advance`. T3 Code's `delegate_task` schema: `timeoutMs` is for `wait` only, at most 45 seconds, and does not cancel a child. |
| 2026-12-18 | T004 | Before: a result followed by prose with `{}` returned `{}`, and a raw line break inside a string returned nothing. After: both parse, and a trailing `}` too. |
| 2026-12-18 | T005 | `node --test tests/run-fidelity.test.ts tests/conduct-thread.test.ts`: 33 pass, 0 fail. `npm run check`: exit 0, 810 tests, 807 pass, 0 fail, 3 skipped. In the kept T3 Code 0.1.16 build folder with every patch applied, `effect-tsgo tsc --noEmit -p apps/web/tsconfig.json` with these interface files: 0 errors, and a planted error was reported. |
