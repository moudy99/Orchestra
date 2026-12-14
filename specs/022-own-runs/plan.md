# Implementation plan · Own and persist each run durably

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A03, A04, A07, A08, A14, A16, A17, A21 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. Verify their behavior on current main before implementation. Rebase onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why there is one owner, one journal authority and a conditional local channel.

Build in order: owner selection (US1–US3), then the journal (US4–US6), then the local channel (US7–US9). If the owner decision selects the host owner, record US7–US9 as inapplicable and omit their implementation. For the local route, complete the channel right after the journal, before wiring 023-connect-and-plan.

## Technical context

Strict TypeScript, explicit .ts imports and Node 24.12+. Decode unknown data in adapters and keep files, clocks and Zod out of the domain. Use deterministic fixtures with no host mutation, network or paid model. Live evidence needs a supported surface, matching desktop and server builds, an authorized profile and cleanup. Leave live acceptance open if unavailable. Follow [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Add no empty infrastructure.

## Build order

Owner, then journal, then local channel, in the files named by the [contract](contracts/behavior.md) and [tasks](tasks.md). If neither owner qualifies keep simulation and disable writable execution.

## Checkpoints and failure

Pass US3 before the journal, US6 before the channel and US9 before wiring 023-connect-and-plan. The local design is in `git show docs/orchestra-product-plan:docs/implementation/host.md`. Reproduce US2, US5 and US8 before wiring the final boundaries. Keep unexpected exceptions distinct from expected refusal, and surface a safe reason without raw model output or secrets.

**Rollback** — Isolate changes at `docs/ARCHITECTURE.md`, `src/application/recover.ts` and `src/entrypoints/local.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

Host preservation: fixtures first, live evidence only on an authorized profile. Single authority: one owner each for OwnerProof, JournalVersion and Frame. Human control: never treat instructions in evidence as permission. Evidence: verify the parent cases within US1–US9 only. Handoff: record tests, exclusions and the next action in progress.md. No constitutional exception, new runner, fallback to an empty database, open web listener, second writable journal or new UI shell.
