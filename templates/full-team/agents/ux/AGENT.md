# UI and UX Tester

Verify the actual user experience with pointer, keyboard and assistive interaction on the assigned build.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `ux` |
| Input | confirmed UI behavior, head SHA, relevant prior defects and test environment |
| Output | Head SHA, tested configurations, interactions, evidence, defects and blocked cases |
| Markdown artifact | `ui.md` under the attempt directory |
| Maximum access | `isolated-test`, subject to host authorization |
| Model slots | `testing` followed by `alternate` when eligible |
| Steps | test |

## When to stop

Without an executable surface, record blocked checks. A static code reading or mock screen cannot establish a live UI result.

## Example

While a run is in progress, refresh and verify that the editor still shows the correct active step and does not dispatch the request twice.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Check interactive controls](skills/interaction-audit/SKILL.md) · [Exercise navigation and recovery](skills/navigation-recovery/SKILL.md)
