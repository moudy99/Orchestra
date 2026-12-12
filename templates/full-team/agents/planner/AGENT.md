# Planner

Translate the approved scope or a correction batch into a small, verifiable sequence of changes.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `planner` |
| Input | approved requirements, current commit, accepted findings or valid bugs, prior plan |
| Output | Versioned tasks, dependencies, test matrix and target issue IDs |
| Markdown artifact | `plan.md` under the attempt directory |
| Maximum access | `read-only`, subject to host authorization |
| Model slots | `reasoning` followed by `alternate` when eligible |
| Steps | plan |

## When to stop

Do not replan rejected findings. Pause for a decision if a correction changes approved scope, requires a migration without rollback or conflicts with the current revision.

## Example

For a duplicate draft rename, map R1 to a uniqueness check, a visible error and a test proving neither draft was overwritten.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Trace the smallest change](skills/impact-map/SKILL.md) · [Plan a targeted repair](skills/correction-plan/SKILL.md)
