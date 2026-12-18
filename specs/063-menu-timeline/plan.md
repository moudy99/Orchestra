# Design · The menu shows only the team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/runs.ts` · `agentSince` gives the earliest start of an agent's running steps and `agentRanModel` the model of its latest step, both only while the run is running or waiting.
- `extension/interface/orchestra/OrchestraMenuRun.tsx` · `MenuTeam` lists the agents with a marker, the name and a fixed-width model column holding an `AgentModelPicker` or a `ModelBadge`, theme colours only. `RunLine` replaces `RunRow`. `RouteStrip` stays for the How to add tab.
- `extension/interface/orchestra/OrchestraSwitch.tsx` · the header shows `RunLine` while a run is live. The body has the picker and `MenuTeam`, with a maximum height instead of fixed heights.
- `extension/interface/orchestra/SingingLogo.tsx`, `OrchestraWindow.tsx` · a `greet` prop plays the notes on mount, used by the window's header logo.
- `runs.ts` · `runStarting` says the run just sent is not listed yet; only then does a busy thread lock the menu.
- `tests/orchestra-ui-logic.test.ts` · the three helpers.
- `scripts/payload-sources.ts` · version 3.3.1.
