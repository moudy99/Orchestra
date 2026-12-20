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

No build is qualified. A future decision must be recorded as a new row for its own pairing.

## Owner-directed pilot pre-release

On 2026-12-14 the project owner chose to publish release 1.0.0 as a pre-release for pilot use before qualification. On 2026-12-15 the owner asked for it to show on the repository page, so it is now marked as the latest release instead of a pre-release. It makes no support claim and does not change the decision above.

| Field | Value |
| --- | --- |
| Candidate | `Orchestra-Setup-1.0.0-x64.exe`, unsigned. Its SHA-256 is in the release notes |
| Desktop and server builds | T3 Code 0.1.16 for both, the only pairing the installer accepts |
| Observed on that pairing | Install, status, uninstall and reinstall. Three real Full Team runs on a throwaway repository, recorded in [033 progress](../specs/033-ship-live-extension/progress.md) |
| Not observed | Upgrade in place, rollback, a T3 update, a restart during a run, export and retention, and the A01 to A25 cases as written |
| Recovery | Run the installer with `--uninstall`. Alt, then View → Restore Bundled Frontend, returns T3 Code's own interface |

## How a decision is made

`decide` in [`scripts/qualify-release.ts`](../scripts/qualify-release.ts) evaluates a qualification record. It returns `qualified` only when all of these hold:

- Each of A01 to A25 has exactly one result for the claimed pairing, with a `pass` verdict and `live` provenance.
- Each result's evidence reference is in the record, and the trusted evidence store attests the same digest, case, pairing, live provenance and pass verdict. Labels in the submitted record cannot stand in for that attestation.
- No result reports a destructive regression.
- The pairing identities and owner are present, all four approvals (access, spending, workspace and rollback) are explicitly granted, a rollback plan is linked and cleanup was verified.

Returned limitations are redacted for credentials. A destructive regression names the recovery owner recorded on the destructive result.

Any other outcome is `unqualified`, and the decision names each failing case and its recovery owner. A destructive regression is listed first. The decision is `incompatible` only when every failure is an `incompatible` verdict, so an incompatible build stays distinct from an untested one. Simulated results never count as live.

Changing the candidate digest, the desktop build or the server build invalidates the prior verdict. Results recorded for another pairing are reported as `stale`, and `verdictFor` finds only an exact pairing match.

## Required trace

A qualifying run follows one authorized disposable project through install, both correction paths, a reconnect, an upgrade and an uninstall. The installer steps are in `installer/windows`:

| Step | Owner | What must be observed |
| --- | --- | --- |
| Preflight | `preflight.ts` | An exclusive lifecycle lease is held for each call. Package compatibility and unsettled writers are checked before anything is recorded or staged. Only owned workers are stopped |
| Upgrade | `upgrade.ts` | The journal is bound to the registration, manifest digest and migration plan. Stages from detected to verified are recorded. The backup is a consistent snapshot that also fixes the report inventory. Each migration returns an atomic receipt, so a crash after a commit is adopted rather than repeated. Compatibility is rechecked before activation. Success requires one active registration, the current pointer, an intact payload and every report digest |
| Reopen and repair | `repair.ts` | An incompatible host, a damaged payload, or an unfinished upgrade or rollback suspends new work without writing. Orchestra never downgrades T3 or changes its update channel |
| Uninstall | `inventory.ts`, `uninstall.ts` | Ownership comes from the installer's own manifest store, never from the caller. A redirected owned location, found before or after workers stop, stops the uninstall before any change. Unregistering and file removal are conditional on the registration version and the file digest, and never follow links. Only evidence that the spec 031 retention policy deems eligible can be removed, and only with a confirmation bound to its scope, identities and digests |
| Verify removal | `verify-removal.ts` | Chat, settings, sessions, updater and user files match the baseline. A surviving owned file, a remaining registration or a changed retained report means the uninstall needs attention |

## Rollback

Rolling back restores the pre-upgrade backup and reselects the previous payload from the trusted manifest store. It is allowed only when no data was written after the upgrade's last own change. The restore itself compares the live data digest atomically. Rollback intent is journaled first, so an interrupted rollback stays suspended until it is finished. If newer evidence exists, rollback is refused and the upgrade must be repaired forward by rerunning it, so committed work is never erased. T3 itself is never downgraded.

## Limitations

- The qualification cases have fixture or simulated evidence only. The pilot installer implements the install and uninstall ports for real. Upgrade, rollback and repair still run only against fakes.
- The first release targets a single authorized user in a local T3 Code project.
- Evidence removal on uninstall delegates to the confirmed retention policy from spec 031.
