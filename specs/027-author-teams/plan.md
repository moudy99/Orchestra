# Implementation plan · Exchange teams and edit agents and routes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11a–W11b · A17, A18, A19, A20 · 2026-12-14. **Predecessors** — 021-bind-models, 026-define-teams. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why exchange, assignments and routes each need their own boundary.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

Exchange (US1–US3) comes first, assignments (US4–US6) add the editing reducer and routes (US7–US9) extend the same reducer.

1. `src/adapters/contracts/portable-team.ts` — Decode one size-bounded JSON document. Validate the version, exact fields, referenced asset hashes and unique logical names. Reject path traversal, links and executable conditions.
2. `src/application/exchange-workflow.ts` — Export an allowlist of revision content only. Strip machine identity, grants, history, local paths and authentication. Import as an untrusted new draft and compile before publish.
3. `src/presentation/designer/ImportPreview.tsx` — Show differences, missing bindings, requested capabilities and name collisions. Confirm explicitly. Cancel leaves the library unchanged. Verify exported bytes against a synthetic secret sentinel.
4. `src/presentation/designer/reducer.ts` — Represent role edits separately from step overrides. Keep undo history keyed by stable IDs. Resetting an override restores inheritance without mutating the base role.
5. `src/presentation/designer/Inspector.tsx` — Add accessible controls for names, separate system text, ordered skill references, tool ceiling, report kind, primary model and editable fallback sequence. Preview inherited and resolved values.
6. `src/application/preview-assignment.ts` — Call the shared binding and compiler policies on synthetic assignments. Return field pointers for blank prompts, duplicate candidates, unknown skills and access conflicts. Make no provider calls.
7. `src/presentation/designer/reducer.ts` — Add typed insert, connect, disconnect, reorder, join, repeat and remove actions. Store coordinates outside execution data. Restore original nodes, ports, edges and selection on undo.
8. `src/presentation/designer/StepList.tsx` — Support all actions using keyboard controls and named fields. Show exact incoming reports, required join members, allowed conditions, return target, maximum visits and exit behavior.
9. `src/presentation/designer/GraphCanvas.tsx` — Bind the same actions to React Flow after UI proof. Convert compiler pointers into focusable diagnostics. Compare list and canvas results on identical input, 200 percent text size and a narrow viewport.

## Integration checkpoint

Run the US3, US6 and US9 regressions from the [contract](contracts/behavior.md) against one Full Team draft.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. Keep the public acceptance boundaries in `tests/exchange-workflows.test.ts`, `tests/edit-assignments.test.ts` and `tests/edit-routes.test.ts`.

## Failure and recovery

Protect the identity and constraints in [PortableTeam.assets, AssignmentDraft.alternates and GraphEdit.edgeIds](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence for each refusal. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/designer/ImportPreview.tsx`, `src/application/preview-assignment.ts` and `src/presentation/designer/GraphCanvas.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owners of PortableTeam, AssignmentDraft and GraphEdit defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A17, A18, A19, A20 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused tests, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
