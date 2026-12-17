# Design · A run that ends when its thread stops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `src/adapters/conductor/journal.ts` · the journal may hold `stopped` with its time and reason. `settle()` returns that stop where the run would otherwise wait, so every later command sees the run as stopped.
- `src/adapters/conductor/conduct.ts` · `stop()` refuses an unknown or ended run with `not-running`, records the stop and publishes the view. `view.ts` dates a stopped run by its stop. `extension/bin/orchestra-run.ts` adds `stop TICKET` under the run's lock.
- `extension/interface/orchestra/logic.ts` · the Delete button's terminal runner becomes `runCommand`, and `stopPlan` builds `node "<version>/bin/orchestra-run.cjs" stop <ticket>` for a ticket that matches Orchestra's own form. `useOrchestraDelete.ts` exposes the runner as `useTerminalCommand`.
- `useOrphanedRun.ts` · reads the thread from T3 Code: its turn, its running subagents and its background tasks. `orphanedTicket` names a running run whose thread is idle. After 20 seconds idle it runs the stop once per ticket in a hidden terminal. The wait covers the moment between an agent finishing and T3 Code waking the thread.
- `OrchestraSwitch.tsx`, `OrchestraMenuRun.tsx` · the menu rebuilt as one panel without padding of its own, `width="lg"`, sections divided by lines. `RunCard` becomes `RunRow`. The off state greys the logo with `grayscale` and adds "(off)" to the label.
- `AgentLineup.tsx` · the model badge may take at most 60% of the row and is cut short.
- `extension/interface/orchestra/designer.ts` · `modelLimit` goes from 40 to 500, so the call lists every ready model. `extension/designer.md` · one confirmation: no other approval question, and a design the user already confirmed is proposed and saved without the save question.
- `scripts/setup-art.ts` · rasterizes the logo's shapes on a 40-pixel grid, two pixel rows per line with half blocks, with stages for the animation, and builds the six-line wordmark with a gradient. `scripts/setup-ui.ts` chooses true colour, 256 colours or none, animates in place when interactive, and themes the spinner, the intro and the outro.
