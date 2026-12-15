# 039 · Settings → Orchestra: list, details, default and history

**Feature branch** `039-settings-orchestra` · 2.0 phase 6 · [2.0 plan](../../docs/ORCHESTRA_2_PLAN.md) · 2026-12-15 · In progress

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As the owner, I want a Settings page that lists my orchestrations, shows each one's route, limits and history, and lets me pick the default, so that I can see what the library holds and choose what a new thread starts with without editing files.

## Scope

Phase 6 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md), section 8. It carries the Settings page, the three rows that put it in T3's own Settings, and the pure rules behind it.

Covers R7 and the Settings half of R1, R6 and R11.

## Exclusions

- No designer. The page's **Create with /add-orch** and each card's edit action point at phase 7.
- No release work.
- No change to how the composer switch behaves; it reads the same two keys this page writes.
