# Implementation plan · Preview a redacted run export

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13b · A17, A23 · 2026-12-13. **Predecessors** — 046-inspect-artifacts, 047-browse-history. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A preview bound to exact bytes prevents an approved list from silently changing between review and export.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/export-policy.ts` — Allowlist public summary fields and selected reports. Remove account state, prompts, credentials, source and private paths by default. List omissions and unknown usage honestly.
2. `src/application/export-run.ts` — Reauthorize, verify each source hash, render sanitized relative names and bind preview to an immutable manifest. Recheck before exclusive staging and publication.
3. `src/presentation/run/ExportPreview.tsx` — Show included and excluded items, reasons and destination. Test synthetic secrets, changed bytes, cancellation, duplicate paths and insufficient disk space. Open the result offline.

## Integration checkpoint

Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/export-evidence.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ExportPreview.manifestDigest](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no unapproved bundle is created and a new preview is required. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/run/ExportPreview.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of ExportPreview defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A17, A23 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No upload, email, external sharing or automated publication.
