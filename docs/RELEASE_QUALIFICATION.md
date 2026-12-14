# Release qualification · Windows pilot

[Documentation index](README.md) · [Spec 032](../specs/032-qualify-pilot/spec.md) · [Evidence](../specs/032-qualify-pilot/progress.md) · [Handoff](HANDOFF.md)

This page records the supported-build decision before Orchestra is offered to another developer. A decision covers one exact pairing: the signed candidate digest, the T3 desktop build and the connected server build. It prepares a decision only. It does not publish binaries, create a release or authorize paid activity.

## Current decision

| Field | Value |
| --- | --- |
| Date | 2026-12-14 |
| Candidate digest | none: no signed candidate exists |
| Desktop and server builds | none observed: spec 001 has no positive host verdict |
| Owner | release maintainer (project owner) |
| Decision | **Unqualified** |
| Failing cases | A01 to A25 are all `missing` live evidence. Every case has fixture coverage only |
| Recovery owner | release maintainer, after 001 verifies a supported surface |

Nothing may be distributed under this decision. A future decision must be recorded as a new row for its own pairing.

## How a decision is made

`decide` in [`scripts/qualify-release.ts`](../scripts/qualify-release.ts) evaluates a qualification record. It returns `qualified` only when all of these hold:

- Each of A01 to A25 has exactly one result for the claimed pairing, with a `pass` verdict and `live` provenance.
- Each result's evidence reference is in the record and its stored digest still matches.
- No result reports a destructive regression.
- The owner is named, the access, spending, workspace and rollback approvals are granted, a rollback plan is linked and cleanup was verified.

Any other outcome is `unqualified`, and the decision names each failing case and its recovery owner. A destructive regression is listed first. The decision is `incompatible` only when every failure is an `incompatible` verdict, so an incompatible build stays distinct from an untested one. Simulated results never count as live.

Changing the candidate digest, the desktop build or the server build invalidates the prior verdict. Results recorded for another pairing are reported as `stale`, and `verdictFor` finds only an exact pairing match.

## Required trace

A qualifying run follows one authorized disposable project through install, both correction paths, a reconnect, an upgrade and an uninstall. The installer steps are in `installer/windows`:

| Step | Owner | What must be observed |
| --- | --- | --- |
| Preflight | `preflight.ts` | Lifecycle lock held. Only owned workers stopped. An uncertain writer stops the operation and is named |
| Upgrade | `upgrade.ts` | Stages from detected to verified are journaled. The backup opens with the expected digest. Each migration is applied once. There is one active registration, and every retained report opens with its original digest |
| Reopen and repair | `repair.ts` | An incompatible host or an unfinished upgrade suspends new work without writing. Orchestra never downgrades T3 or changes its update channel |
| Uninstall | `inventory.ts`, `uninstall.ts` | A redirected owned location stops the uninstall before any change. Only verified owned files and the exact registration are removed. Reports are kept unless removal is confirmed against the exact list shown |
| Verify removal | `verify-removal.ts` | Chat, settings, sessions, updater and user files match the baseline. Leftovers and retained reports are listed |

## Rollback

Rolling back restores the pre-upgrade backup and reselects the previous payload. It is allowed only when no data was written after the upgrade's last own change. If newer evidence exists, rollback is refused and the upgrade must be repaired forward by rerunning it, so committed work is never erased. T3 itself is never downgraded.

## Limitations

- Every result so far is fixture or simulated evidence. The host ports are fakes until 001 verifies a supported surface.
- The first release targets a single authorized user in a local T3 Code project.
- Evidence removal on uninstall delegates to the confirmed retention policy from spec 031.
