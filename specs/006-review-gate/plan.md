# Plan · Review gate

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Trigger once after Validation and scope. Serialize by head. Publish the required check on the PR SHA. Verify the exact base, head, report and latest Actions checks before writes. Separate credentials and never run PR code in privileged jobs.

Pin the first owner revision. Rebase after all four checks pass and remove the pin. Keep repairs off. See [recovery](../../docs/PR_REVIEW.md#verify-or-recover).
