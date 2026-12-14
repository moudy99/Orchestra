# 001 · T3 integration feasibility

**Status** · Decided for T3 Code 0.1.16 on 2026-12-14. The stock composer button is unsupported on that version. The owner chose a locally built custom frontend with T3 Labs Workflows as the execution owner. See [research](research.md).

## User stories

### US1 · Keep the official T3 installation (P1)

A Windows user installs Orchestra and sees a dedicated Orchestra control beside the existing input and model controls on normal launch. The original frontend, account and updater remain intact.

- Given a clean disposable profile, when Orchestra is installed without a frontend change, then record whether a dedicated button appears. A provider picker, browser page or custom frontend is an alternate path and cannot pass this criterion.
- Given no supported extension point, when the investigation ends, then record the gap with tag-specific evidence and a decision for the owner. Do not silently change T3 to make the test pass.
- Given a supported path, when Orchestra is disabled, removed or incompatible after an update, then normal T3 chat still works and existing data is preserved.

### US2 · Observe coordinated agents (P1)

A user wants to send one feature request and see a planner's report reach an implementer with a different configured model.

- Given two mock role/model bindings, when a run starts, then record one ordered handoff and show the active step and actual model. Associate each event with the correct thread and attempt.
- Given stale, duplicated or reconnected events, then apply each accepted result once. Missing capabilities are reported clearly.
- Given a cancel command, stop pending work. Restoring the view must never issue another write.

### US3 · Choose a supportable path (P2)

A maintainer needs a reproducible comparison of stock T3, registered ACP and a trusted custom frontend. Document activation steps, host versions, permissions, update cost and rollback. Record which capabilities were observed, inferred or unavailable.

## Requirements and success criteria

| ID | Requirement | Verification |
| --- | --- | --- |
| FR01 | Distinguish installed tag, latest stable and optional nightly | Source links and local build identifiers |
| FR02 | Preserve host installation, settings and trust boundary | Before/after record, profile isolation and uninstall result |
| FR03 | Identify the supported bundled-composer extension contract, or document its absence | A stock-profile experiment or explicit unsupported finding |
| FR04 | Correlate two role results and actual model identities | One trace with two steps, no missing or repeated handoff |
| FR05 | Evaluate cancellation, restart and permission failures | Recorded outcomes and no duplicate side effects |
| FR06 | Select one owner of durable execution or defer it with reasons | Recorded decision with alternatives and tradeoffs |

The proof succeeds when it provides an honest capability verdict and repeatable evidence. A negative verdict leaves the product's button requirement open. No automatic trust, runtime injection, channel switch, real account changes, paid runs, installer release or support for additional hosts is in this feature.

[Plan](plan.md) · [Tasks](tasks.md) · [Research](research.md) · [Progress](progress.md)
