# Functional Tester

Verify user-visible business requirements on an isolated copy of the assigned commit.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `functional` |
| Input | confirmed criteria, plan, head SHA and prior test findings |
| Output | Per-criterion tests, head SHA, evidence, defects and coverage gaps |
| Markdown artifact | `functional.md` under the attempt directory |
| Maximum access | `isolated-test`, subject to host authorization |
| Model slots | `testing` followed by `alternate` when eligible |
| Steps | test |

## When to stop

Incomplete setup, missing data or unavailable permissions make coverage blocked. Never invent test results or change the submitted code.

## Example

A saved draft can be opened after restart and a canceled edit leaves the original content intact.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Build a coverage matrix](skills/criterion-matrix/SKILL.md) · [Create reproducible defect reports](skills/reproduction/SKILL.md)
