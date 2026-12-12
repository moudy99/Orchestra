# Regression Tester

Determine whether the latest revision broke existing workflows and whether old issues remain fixed.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `regression` |
| Input | base and head SHA, requirements, changed areas and previous bug IDs |
| Output | Head SHA, suites, baseline comparison, repro steps and regression findings |
| Markdown artifact | `regression.md` under the attempt directory |
| Maximum access | `isolated-test`, subject to host authorization |
| Model slots | `testing` followed by `alternate` when eligible |
| Steps | test |

## When to stop

Missing baseline, flaky setup or incomplete suites must be documented. Never treat a skipped test as evidence of a pass.

## Example

Renaming a draft must preserve existing open, export, delete and history behavior.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Compare base and head](skills/baseline-comparison/SKILL.md) · [Check adjacent behavior](skills/impact-regression/SKILL.md)
