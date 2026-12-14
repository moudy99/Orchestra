# 021 · Offline evidence

[Tasks](tasks.md) · [Tests](../../tests/bind-models.test.ts) · [Prerequisites](plan.md)

2026-12-13 · Mapped W05c and W06a/b to scenarios and acceptance cases.

2026-12-14 · Node 24.19, synthetic grants and starter limits.

| Tasks | Result |
| --- | --- |
| T001–010 | Clean baseline 214 tests. Four budget checks. A12 allows visit 100, blocks 101, counts overlapping time once and stops at both clock limits. |
| T011–018 | Six focused tests. A17 rejects unsupported tools and options. Staff overrides stay isolated. |
| T019–026 | Twelve focused tests. A03 preserves digests on C. A13 permits one retry and skips duplicates and denied destinations. A14 holds missing or stale evidence. |
| T027–028 | Spec Kit, lint, boundaries, 226 tests, build and both demos passed. Reviewed rollback. |

## PR 29 · 2026-12-14

1. REV-001 closes confirmed stops atomically, leaving uncertain work open. REV-002 guards retry transitions. 14 focused and 228 total tests passed.
2. REV-001 pauses recovery without atomic settlement. REV-002 reconciles invalid budget data without committing a partial stop. Both regressions reproduced before fixing. 16 focused and 230 total tests, lint, build and both demos passed.

3. REV-001 reproduced a regressed clock. Claim and both send guards now reconcile without sending or charging. 17 focused and 231 total tests, lint, build and both demos passed.

Reconcile open intervals before resuming live work. The owner closes spans for human waits. Live provider and desktop evidence still need 001. After review and merge start 022 T001 for persistence.
