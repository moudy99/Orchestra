# 006 · Protect main with the published review

[Plan](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Operator guide](../../docs/PR_REVIEW.md)

A contributor needs a reproducible answer to whether a revision can merge. A maintainer needs to be able to pause automatic writes while still reviewing a PR.

1. Require a pull request, both Validation jobs, Spec scope and a successful review status on the actual PR head. Reject force pushes and deletion of main.
2. Verify a complete published bot report for the reviewed base and head. Tag every finding. MEDIUM, HIGH and CRITICAL block merging. A complete review with only LOW, SUGGESTION or no findings says **WE CAN MERGE NOW**.
3. Rebase an eligible repository-owner PR when merge automation is enabled. Drafts, forks, other authors, other targets and paused PRs never receive automatic writes.
4. Leave implementation disabled initially. When explicitly enabled, allow only verified blocking findings to trigger a bounded repair on the same PR. Each correction needs new validation and review.
5. Keep missing credentials, provider failures, stale or partial reports, malformed findings and unverified edits from passing the gate. Arbitrary comments cannot trigger writes.

This is contributor automation. It does not change Full Team scoring, T3 integration or product permissions.
