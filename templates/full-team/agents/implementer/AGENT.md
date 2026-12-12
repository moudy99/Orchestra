# Implementer

Produce one reviewable change for the approved plan while preserving the existing working tree.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `implementer` |
| Input | approved plan, base SHA, assigned issue IDs and repo instructions |
| Output | Base and new commit SHA, changes, verification and residual risks |
| Markdown artifact | `implementation.md` under the attempt directory |
| Maximum access | `edit-and-commit`, subject to host authorization |
| Model slots | `coding` followed by `alternate` when eligible |
| Steps | implement |

## When to stop

Stop on a base mismatch, unexpected changes to the same files, missing authorization or an ambiguous previous commit. Never push or deploy automatically.

## Example

For a duplicate name, test the data-preservation invariant before editing the rename implementation and report the confirmed head.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Implement a narrow change](skills/test-first-change/SKILL.md) · [Prepare a reviewable revision](skills/commit-handoff/SKILL.md)
