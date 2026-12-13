# Orchestra for Claude Code

@AGENTS.md

The imported contributor instructions apply to Claude Code too. They include the project overview, source map and reading order. Before editing, read [current work](docs/HANDOFF.md) and the active feature documents. Use the same Clean Architecture boundaries, verification and publishing rules as Codex.

Use the repo's `/speckit-analyze` for an existing spec or `/speckit-specify` for new scope. Select the feature first as described in [development](docs/DEVELOPMENT.md). Do not reinitialize the project when resuming it.

Project skills in `.claude/skills` mirror the custom Codex skills. Use `/orchestra-handoff`, `/orchestra-t3`, `/orchestra-workflow`, `/orchestra-review` and `/orchestra-qa` as appropriate. Commit as Moudy-Agent alone without model names or co-author trailers.
