# Plan · Review gate

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

GitHub associates a workflow_run listener with the default branch. Report a separate GitHub check run against the validated head. Trigger once after Validation, including scope. Serialize all writes by head, check the three successful Actions jobs across all pages, and reuse the published review for the same base and head. Old review formats need a fresh review.

The trusted publisher classifies validated findings and adds the review ID reference to workflow outputs. Recheck the exact GitHub report before either reusable workflow writes. Keep model credentials separate from publishing credentials. Use a non-force update to the original branch and a head-pinned rebase. Never run PR code in privileged jobs.

Require all four checks before bootstrap. Pin the reviewed owner revision for the initial run. Verify publication and rebase only on success. Remove the pin. Leave repairs off. See [recovery](../../docs/PR_REVIEW.md#verify-or-recover) for rollback.
