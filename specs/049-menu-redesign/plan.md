# Design · The Orchestra menu, redesigned (3.0, part 6)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The logic

`extension/interface/orchestra/runs.ts` gains two pure functions, tested without React.

- `routeMarks(nodes, view)` gives one mark per route step. It reads the steps of the published run view in order, keeps the states seen for each route step and remembers the step reached last. A step after that one is `ahead` unless the run completed. A step with no state of its own is `passed`. Otherwise `running` wins over `waiting`, and then the newest state of each agent role decides: one failure makes the step `failed`, so an answered pause question does not hide it and a passed retry clears it. An agent step names its route step in `node`. A question step does not, so it is matched by its name `n-<node>-<visit>`, longest node first.
- `runDetail(view)` gives the second line of the run card.

`RunStep` gains the optional `node`, which the published view already carries.

## The components

- `OrchestraMenuRun.tsx` (new) · `RunCard`, a button that shows the state dot, `runWords`, the elapsed time from `useNow` and the detail line with the working step's model. `RouteStrip`, an ordered list of chips with an icon and a screen-reader word per mark. A step shows a short word for its kind unless the orchestration gave it its own label.
- `OrchestraSwitch.tsx` · the popup's content moves to `SwitchPanel`, which is mounted only while the menu is open and reads the run view there, every 4 seconds. The route gets the view only when the view belongs to the chosen orchestration. `ConductorRow` sits above the scrolling agent list in the same box. `ApprovalNote` and the footer's status words are removed; the footer carries the note.
- `OrchestraRunDetails.tsx` · `useNow` is exported for the card.
- `patches.mjs` · P2 passes `conductor: { instanceId: selectedInstanceId, model: selectedModel }`, both already in scope in `ChatComposer`.

The colours, radii and type sizes are the ones the lineup and the run details already use.

## Tests

- `tests/orchestra-ui-logic.test.ts`: the marks while an agent works, while a question waits, with no step yet, after a correction round, for a finished run, for a stopped run with a step outside the route, for parallel testers and for two step names where one starts with the other; and every case of the detail line.
- `tests/interface-patches.test.ts` covers P2 through the patch table.
- The interface is type-checked against the T3 Code 0.1.16 source with the patches applied.
