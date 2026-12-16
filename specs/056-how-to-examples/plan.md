# Design · Examples in the How to add tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/howto.ts` · new. The two prompts, the words that explain a prompt's parts, what an edit can change, and the agents and route of the two results.
- `extension/interface/orchestra/OrchestraHowTo.tsx` · new. The tab: the four steps, the add example with its result, the edit example with its result and its changes. The result reuses `RouteStrip` and `AgentLineup`, so it looks like the menu.
- `extension/interface/orchestra/OrchestraWindow.tsx` · the tab's old body is removed and `OrchestraHowTo` takes its place.
- `extension/designer.md` · a paragraph on an agent's system prompt and skills assets.
- `scripts/payload-sources.ts` · ships the two new files.
- `README.md` · the How to add tab and what an edit can change.

## Tests

- `tests/orchestra-howto.test.ts`: both prompts are designer commands with four numbered lines, each numbered agent of the add prompt is in the result with its name, role and permission, the edited result changes exactly the two agents the edit names, and every step of the route names an agent of the result.
