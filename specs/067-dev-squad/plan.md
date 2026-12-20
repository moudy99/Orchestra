# Design · Dev Squad, a three-agent default team

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Dev Squad is a schema 2 document in `templates/dev-squad.v2.json`, shipped next to `full-team.v2.json`. Its route uses existing step kinds: `requirements` (Walter), `human`, `change` (Jesse), `task` (Gus), a second `change` and `task` for the single correction round, and `summarize` (Gus). Neither correction edge repeats, so the run reaches the report whatever the recheck finds, and the safety checks for approval, report and writers apply unchanged.

A human step may carry `settings.confirm`. With nothing open, it asks Approve, Change or Stop and shows the plan. Without the setting it keeps auto-approval. Only a score review may set `fixAbove`, and only a human step may set `confirm`.

The library generalizes starter installation and model binding by workflow id and reserves `dev-squad`. `orchestra-lib seed` installs Full Team first, then Dev Squad from the folder that holds the starter. It reports `squadSkipped` instead of failing.

`task` receives the approved scope, the base commit or the implementer's change summary like `inspect`, and the pending findings when it rechecks. Each `task` verdict goes into the run history, so the final report names findings that are still open. Approval counts only from the T3 Code app. The snapshot contract accepts `confirm` on a route, so the menu can publish Dev Squad.
