# Plan · Review gate

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

GitHub associates a workflow_run listener with the default branch. Report a separate commit status against the validated head. Both upstream completion events can arrive first. Serialize by head, check the three successful Actions jobs, and reuse the published review for the same base and head. Old review formats need a fresh review.

The trusted publisher classifies validated findings and adds the review ID reference to workflow outputs. Recheck the exact GitHub report before either reusable workflow writes. Keep model credentials separate from publishing credentials. Use a non-force update to the original branch and a head-pinned rebase. Never run PR code in privileged jobs.

Roll out PR enforcement and the three existing checks first. Bootstrap the trusted listener with a verified review and rebase, then require the new status. Exercise a paused PR before enabling automatic merge. Leave repairs off. See [recovery](../../docs/PR_REVIEW.md#verify-or-recover) for rollback.
