# 038 · Composer switch, first-send start, live panel and step notices

**Feature branch** `038-composer-orchestra` · 2.0 phase 5 · [2.0 plan](../../docs/ORCHESTRA_2_PLAN.md) · 2026-12-15 · Not started

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As the owner, I want the Orchestra switch in the composer, a dialog that shows the active orchestration and its agents with their model logos, the first message of a thread starting a run in the background, a live panel for that thread's run, and a notice for every finished step, so that starting and watching an orchestration feels like part of T3 Code rather than a separate page.

## Scope

Phase 5 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md), section 8. It carries the interface work and the patch rows that insert it. The installer patch table already exists in `extension/interface/patches.mjs` with rows P1 and P2, which phase 4 ships; this phase adds P3 to P12.

## Moved here from 037

These tasks need the components this phase builds, so they moved out of `037-install-orchestrations`:

- the patch rows that insert the switch, the first-send hook, the slash commands, the call divider, the run notices and the Settings route;
- the fixtures for those rows;
- the marker's `ui: 2` claim, which only becomes true once the components exist.

## Exclusions

- No Settings page. That is phase 6.
- No designer. That is phase 7.
- No release. That is phase 8.
