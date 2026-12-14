# Implementation plan · Complete a Full Team run and rebuild its view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W09b, W12b · A03, A10–A12, A14–A17, A21 · 2026-12-14. **Predecessors** — 010-store-artifacts, 011-scope-handoffs, 013-journal-transitions, 015-accept-results, 018-join-testers, 019-validate-defects, 023-connect-and-plan, 024-deliver-changes. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

The chosen approach is in [research](research.md). The journey (US1–US3) comes first, the final report (US4–US6) consumes its verified outcome and the run view (US7–US9) projects the same committed journal.

## Technical context

Use strict TypeScript, explicit .ts imports and Node 24.12+. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. The journey and final report use deterministic fixtures with no host mutation, network access or paid model, with live permissions outside this change. The run view uses the existing TypeScript core for commands and projections and binds React only at the approved presentation boundary. Test it with an injected client and a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner per durable change.

## Build order and boundary decisions

1. `src/application/test-revision.ts` — Reserve distinct isolated test assignments. Share only immutable reviewed inputs. Fan out within capacity, join all required reports, then request one independent Staff adjudication.
2. `src/application/full-team.ts` — Compose existing use cases through one journal. Route valid defects back through the same Planner, Implementer and Reviewer path. Reopen coverage on each new head and preserve advisory decisions.
3. `tests/support/rename-journey.ts` — Drive H0 to H3 with one review fix and one QA fix. Repeat with one tester, lost acknowledgement, out-of-order results and restart. Assert three commits, two charged rounds and one finalization request.
4. `src/domain/completion.ts` — Reconcile all criteria, review clearance, tester membership, issue dispositions and unsettled operations. Reject missing verification even when the summary claims success.
5. `src/application/finalize.ts` — Render final-report.md and a machine-readable index from verified facts. Link the immutable outputs and terminal event atomically under a stable finalization key.
6. `src/adapters/artifacts/final-report.ts` — Build safe references with unknown cost explicitly represented. Reopen corrupted and missing artifacts as unavailable after completion without rewriting history.
7. `src/application/views.ts` — Reduce committed batches into a read-only snapshot. Group by visit and attempt. Project terminal state, questions, active model identities and counters. Ignore exact repeats and flag conflicting duplicates.
8. `src/application/subscribe.ts` — Acquire a snapshot and buffered changes without a subscription gap. Resume after its high-water mark. Fetch missing ranges, bound the queue and replace the snapshot on overflow or expired history.
9. `src/adapters/t3/subscriptions.ts` — Share one subscription per project and run. Dispose on access loss or project switch. Prevent ephemeral tokens or late superseded events from changing a committed decision.

## Integration checkpoint

Run the US3, US6 and US9 checks from the [spec](spec.md). Keep the public acceptance boundaries in `tests/exercise-team.test.ts`, `tests/finalize-run.test.ts` and `tests/project-run-events.test.ts`. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout.

## Failure and recovery

Protect the identity and constraints in [Journey.groupIds, FinalIndex.artifacts and ViewCursor.sequence](data-model.md). Reproduce US2, US5 and US8 before wiring each boundary and compare before and after evidence. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without raw model output or secrets.

**Rollback** — Isolate changes at `rename-journey.ts`, `final-report.ts` and `subscriptions.ts`. Preserve previous accepted evidence and the v1 entrypoint. Version any new persisted format, test a prior snapshot and an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Follow the fixture and live evidence rules in the technical context. |
| II · Single authority | One owner per record, as in the contract. Views and fixtures cannot dispatch. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A10–A12, A14–A17, A21 within this boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
