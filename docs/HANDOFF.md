# Project handoff

**Current state · 2026-12-14** · Specs 007 to 020 are merged. The official T3 installation remains untouched. See [the full plan](FULL_PLAN.md) and [documentation](README.md).

| Work | Branch | State and next action |
| --- | --- | --- |
| Integration feasibility | `001-t3-integration` | Check matching host tags and confirm stock composer capabilities |
| Role library | `002-full-team` | Checked offline. Verify host prompt support through spec 001 |
| Review gate | `main` | Automated reviewer paused since 2026-12-14. Run a local review subagent before every push. With authorization, merge by rebase after Validation passes. See [the PR review guide](PR_REVIEW.md#current-status-automated-review-paused) |
| Later specs | `021-bind-models` to `032-qualify-pilot` | 12 specs are specified on their own branches in build order: each depends only on lower numbers. 021 to 023 implemented offline. 024 merged in three PRs. 025 landed in three PRs: journey, completion, then views. Check open PRs first |

The pushed 016 to 020 branches are stacked on an older 015, so their history includes pre-review commits. Rebuild each one as described in [stacked branches](DEVELOPMENT.md#stacked-branches-and-review-limits) rather than rebasing it.

## Resume

1. Run `git status --short --branch` and `git log -3 --oneline`. Inspect uncommitted work and the current branch's progress log.
2. Run `npm ci --ignore-scripts`, `npm run check` and `npm run demo`. The synthetic run exercises one review correction and one bug correction.
3. Use [developer setup](DEVELOPMENT.md) to select an existing spec. Check requirements, tasks, progress and evidence. Update the affected reference before handing off.
4. Keep each spec in its own branch and PR. Agent commits use Moudy-Agent alone without model attribution.

**Unverified** · Live agents, actual system prompt support, provider limits, approval identity, streaming, real Git effects by the product, persistence, automatic composer integration and desktop installation.

**003-pr-review and 005-review-skills** · See [the operations guide](PR_REVIEW.md). On branch `005-review-skills`, verify the current PR head against the published bot review after Validation. Check the separate Reviewer agent run if a report is missing. Local tests cannot confirm a provider response. Record live evidence on the PR to avoid triggering an extra review.

**004-workflow-guide** · The offline walkthrough illustrates decisions with synthetic data. Keep its score threshold, roles and route in sync with the Full Team template. Test keyboard operation, mobile width and both sides of each gate.

**006-review-gate** · [PR 6](https://github.com/moudy99/Orchestra/pull/6) merged after the published review passed. The bootstrap pin was removed. Keep Neon disabled pending an authorized trial. See the [operator guide](PR_REVIEW.md).

**007-approve-scope** · [Why 007 can proceed before 001](SCOPE_APPROVAL.md) · [Offline evidence](../specs/007-approve-scope/progress.md). After merge, select the existing `008-decode-reports` branch. Continue [001 T003](../specs/001-t3-integration/tasks.md) independently. Live integration remains unverified.

**008-decode-reports** · [Report decoder](../specs/008-decode-reports/contracts/behavior.md) and [offline evidence](../specs/008-decode-reports/progress.md). Diagnostics now follow declared schema fields only. A decoded report is still untrusted. After merge, use `009-correlate-results` to bind each delivery to a trusted attempt, head and source before accepting it.

**009-correlate-results** · [Contract](../specs/009-correlate-results/contracts/behavior.md) and [offline evidence](../specs/009-correlate-results/progress.md). Each delivery is bound to the trusted dispatch by project, source and external reference, then classified as current, stale, unattributed or invalid. Redelivery returns the stored disposition, and changed bytes are a conflict. Only new current evidence yields a proposal, with model identity unverified. After merge, use `010-store-artifacts`.

**010-store-artifacts** · [Contract](../specs/010-store-artifacts/contracts/behavior.md) and [offline evidence](../specs/010-store-artifacts/progress.md). Each visit saves `report.json` and an inert `<kind>.md` in its own folder under a root outside Git. An intent is reserved before staging, and the artifact is linked only after both digests verify. Unlinked bytes never open. Recovery links matching bytes once and preserves conflicting bytes. The ledger is still an in-memory double. After merge, use `011-scope-handoffs`.

**011-scope-handoffs** · [Contract](../specs/011-scope-handoffs/contracts/behavior.md) and [offline evidence](../specs/011-scope-handoffs/progress.md). A handoff lists only granted artifacts for the role's needed kinds and splits issues into required and advisory with the team threshold. Reads recheck the grant and destination, refuse junctions, escapes and changed digests, and return every input or none. After merge, use `012-start-run`.

**012-start-run** · [Contract](../specs/012-start-run/contracts/behavior.md) and [offline evidence](../specs/012-start-run/progress.md). A start command is canonically hashed and bound to its request key. One transaction commits the receipt, a frozen revision snapshot pinned to the head, the started event and one interview intent. A reused key with changed inputs is a conflict. The run store is still a transactional fake. After merge, use `013-journal-transitions`.

**013-journal-transitions** · [Contract](../specs/013-journal-transitions/contracts/behavior.md) and [offline evidence](../specs/013-journal-transitions/progress.md). A transition checks its request receipt and expected version, numbers events contiguously and commits state, events and receipt together. Version counts commits and sequence counts events. Replay from sequence zero reproduces stored state. After merge, use `014-claim-assignments`.

**014-claim-assignments** · [Contract](../specs/014-claim-assignments/contracts/behavior.md) and [offline evidence](../specs/014-claim-assignments/progress.md). One worker claims a pending operation with a token and lease, and sends outside the transaction under a stable effect key. Recovery releases only proven unsent work, adopts known results and leaves unknown outcomes uncertain without resending. A replaced token cannot send. After merge, use `015-accept-results`.

**015-accept-results** · [Contract](../specs/015-accept-results/contracts/behavior.md) and [offline evidence](../specs/015-accept-results/progress.md). Evidence is staged outside the transaction. Eligibility is checked again against the barrier, acknowledged attempt, head and trusted route. One transaction settles the attempt, records the settlement, links the artifact and appends the next intents. Duplicates and replays return the recorded outcome. After merge, use `016-control-run`.

**016-control-run** · [Contract](../specs/016-control-run/contracts/behavior.md) and [offline evidence](../specs/016-control-run/progress.md). The owner pauses, resumes or cancels at an expected version. The barrier commits before stops are requested, and cancel dominates. Resume waits for unsettled writers and revalidation. Recovery rebuilds unsettled keys and keeps uncertain writers visible. After merge, use `018-join-testers`.

**017-score-reviews** · [Contract](../specs/017-score-reviews/contracts/behavior.md) and [offline evidence](../specs/017-score-reviews/progress.md). Staff scores must cover every review finding exactly once on the review's head. Scores strictly above 5 form one correction batch in review order, and every decision is recorded with the review digest. Gaps pause with the missing, repeated or unexpected IDs named. After merge, use `018-join-testers`.

**018-join-testers** · [Contract](../specs/018-join-testers/contracts/behavior.md) and [offline evidence](../specs/018-join-testers/progress.md). Required tester slots and attempts are frozen on the reviewed head. Only the active attempt's report counts, once per slot. The last report reserves one join key and one validation intent in the same transaction. A missing slot retries alone. After merge, use `019-validate-defects`.

**019-validate-defects** · [Contract](../specs/019-validate-defects/contracts/behavior.md) and [offline evidence](../specs/019-validate-defects/progress.md). Tester observations merge only on matching criterion, behavior and reproduction, never on title. Conflicting links and missing decisions block completion. Each canonical issue needs one disposition with rationale and evidence, and every valid defect returns to planning. After merge, use `020-bound-corrections`.

**020-bound-corrections** · [Contract](../specs/020-bound-corrections/contracts/behavior.md) and [offline evidence](../specs/020-bound-corrections/progress.md). Correction rounds are charged once per round id against the review, QA, combined and per-issue limits, with every limit checked first. Aliases resolve to canonical ids. An exhausted limit pauses the run with the limit named and writes no round or Planner intent. After merge, continue with the next spec in the register.

**021-bind-models** · [Scope](../specs/021-bind-models/spec.md) · [Offline checks](../specs/021-bind-models/progress.md). The run owner supplies trusted activity intervals and grants. Preserve that boundary during persistence. After merge run `git switch 022-own-runs` and read T001.
**022-own-runs** · [Scope](../specs/022-own-runs/spec.md) · [Offline checks](../specs/022-own-runs/progress.md). No owner is proven, so live writes stay disabled. The local bridge tasks wait for 001.
**023-connect-and-plan** · [Scope](../specs/023-connect-and-plan/spec.md) · [Offline checks](../specs/023-connect-and-plan/progress.md). Drafts and plans are checked. The T3 connection waits for 001.
**024-deliver-changes** · [Scope](../specs/024-deliver-changes/spec.md) · [Progress](../specs/024-deliver-changes/progress.md). Workspace merged in PR 35 and the commit in PR 37. Review merged in PR 38. T023 stays open: model attribution and quota fallback need the live binding.
**025-complete-runs** · [Scope](../specs/025-complete-runs/spec.md) · [Progress](../specs/025-complete-runs/progress.md). The journey (T001–T009) and completion (T010–T016) are merged. The views (T017–T026) are in review on `025-run-views`. Live acceptance (A03, A10–A12, A14–A17, A21) waits for 001. After merge run `git switch 026-define-teams` and read T001.
**026-define-teams** · [Scope](../specs/026-define-teams/spec.md) · [Progress](../specs/026-define-teams/progress.md). Revisions, graph compilation and the library are implemented offline. T023 and the presentation half of T026 wait for an approved host surface (001). After merge run `git switch 027-author-teams` and read T001.
**027-author-teams** · [Scope](../specs/027-author-teams/spec.md) · [Progress](../specs/027-author-teams/progress.md). Exchange, assignment preview and the designer reducer are implemented offline. T007, T010, T013, T018, T021, T023 and T026 are views that wait for an approved host surface (001). After merge run `git switch 028-start-runs` and read T001.
**028-start-runs** · [Scope](../specs/028-start-runs/spec.md) · [Progress](../specs/028-start-runs/progress.md). Draft recovery, verdict-gated registration, composer mode and single submission are implemented offline. T004, T007, T010, T013, T015, T018 and T020 are views waiting for an approved host surface, and live registration needs a positive 001 verdict. After merge run `git switch 029-follow-runs` and read T001.
**029-follow-runs** · [Scope](../specs/029-follow-runs/spec.md) · [Progress](../specs/029-follow-runs/progress.md). Chat projection, question card, visit projection with allowed actions and project settings are implemented offline. T004, T005, T007, T010, T013, T015, T018, T023 and T026 need the views or the host rendering binding from 001. After merge run `git switch 030-inspect-history` and read T001.
**030-inspect-history** · [Scope](../specs/030-inspect-history/spec.md) · [Progress](../specs/030-inspect-history/progress.md). Report tracing, consistent history pages and restart choices are implemented offline. T005, T009, T012, T016, T021 and T023 need the `.tsx` views from 001. After merge run `git switch 031-records-and-install` and read T001.
**031-records-and-install** · [Scope](../specs/031-records-and-install/spec.md) · [Progress](../specs/031-records-and-install/progress.md). Redacted export, retention-safe removal and an offline installer with a fixture host are implemented. T007, T009, T014 and T016 need the `.tsx` previews from 001, and a real install needs a signed package, a positive 001 verdict and explicit authorization. After merge run `git switch 032-qualify-pilot` and read T001.
**032-qualify-pilot** · [Scope](../specs/032-qualify-pilot/spec.md) · [Progress](../specs/032-qualify-pilot/progress.md). Upgrade with verified backup and forward repair, safe uninstall and the release decision are implemented offline against a fixture host. The pilot is recorded as unqualified in [release qualification](RELEASE_QUALIFICATION.md). Live qualification needs a positive 001 verdict, a signed candidate and explicit authorization. After merge, every later spec is offline-complete, so the next action is spec 001.
