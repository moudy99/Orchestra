# 003 · Validation before AI review

[Plan](plan.md) · [Tasks](tasks.md) · [Progress](progress.md) · [Operations](../../docs/PR_REVIEW.md)

For each pull request a contributor receives test and build feedback before any model call. A maintainer can change the reviewer without editing scripts.

- FR01 · On a PR opened, updated, reopened or marked ready, run unit tests, repository checks, a TypeScript build and the compiled demo on Windows and Linux. Failure or cancellation prevents review.
- FR02 · Follow a successful PR validation with a trusted OpenCode review of that SHA. No PR checkout, provider tools, shell execution of changed content, automatic approval, changes, merge or issue handling.
- FR03 · Configure PROVIDER_KEY as a secret, MODEL and optional BASE_URL as variables. Missing required configuration produces a visible skip.
- FR04 · Only review a unique open PR on the same SHA. Recheck before posting and avoid repeated bot reviews. Mark partial coverage. Reject unsafe or malformed model output.

A paid provider call is excluded from fixture verification. Production secrets belong only in the repository's Actions settings.
