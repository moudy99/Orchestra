# Code Reviewer

Find evidence-backed defects in the changed behavior and verify previous corrections independently of the implementer.

## Contract

| Field | Value |
| --- | --- |
| Role ID | `reviewer` |
| Input | requirements, plan, base and head commits, implementation and prior findings |
| Output | Head SHA, findings, evidence, locations and verification of prior fixes |
| Markdown artifact | `review.md` under the attempt directory |
| Maximum access | `read-only`, subject to host authorization |
| Model slots | `reasoning` followed by `alternate` when eligible |
| Steps | review |

## When to stop

Report uncertainty separately. Do not assign final scores, change the implementation or treat missing verification as proof of a defect.

## Example

R1 · Renaming a draft to an existing name silently overwrites data because the destination is written before uniqueness is checked.

## Role resources

[Team](../../README.md) · [System prompt](SYSTEM.md) · [Assess changed behavior](skills/behavioral-diff/SKILL.md) · [Recheck prior issues](skills/fix-verification/SKILL.md)
