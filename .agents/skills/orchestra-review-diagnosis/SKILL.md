---
name: orchestra-review-diagnosis
description: Trace an Orchestra PR through Validation and the OpenCode reviewer when a review is missing, delayed, skipped, duplicated or failed. Use for pipeline status rather than evaluating the findings.
---

Read `docs/PR_REVIEW.md`. Capture the PR number, open state, head repository, branch and full head SHA. Use read-only PR and Actions evidence. Keep credentials, raw provider output and unrelated logs out of the report.

1. Find the **Validation** run for this PR revision and confirm the event is `pull_request`. Both OS jobs must succeed. If validation failed, identify the first failing step. If pending, report pending. A successful push to main does not qualify.
2. Look for **Reviewer agent** in Actions separately. Its run can show the default branch's SHA. Match the triggering Validation run ID through the event or run relationship where available. If ambiguous, state that correlation is unverified.
3. Inspect job and step conclusions. A successful job can still skip the model. Check preparation for an outdated PR, an existing review or no usable text. Check configuration for a missing `PROVIDER_KEY` secret or `MODEL` variable by name only. Distinguish installation, provider execution, output parsing and publication failures. Do not infer a bad key from a generic failure.
4. Verify publication using the PR's reviews, not just timeline comments. Look for `github-actions[bot]`, a matching review commit and the marker `<!-- orchestra-review:FULL_SHA -->` with the actual full SHA. Count unique matching reviews. Preserve partial coverage. A report with zero findings is still a review.

Return the PR and revision, links to available evidence, last confirmed stage, remaining uncertainty and one next action. If the head changed, label older evidence separately. Avoid retrying, editing settings or spending more quota unless authorized.
