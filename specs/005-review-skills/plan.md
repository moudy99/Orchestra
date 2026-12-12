# Plan · Review workflow skills

Keep diagnosis separate from code review. The first skill traces the PR head through Validation, the default-branch reviewer and GitHub's review record. The second checks an existing report against the spec and code. Keep the workflow itself unchanged so this PR tests the deployed configuration.

Author both skills under `.agents/skills`, mirror with `npm run skills:sync` and verify both sets. Check the decision rules against the known configuration skip from PR 4 and a synthetic stale finding. Run the repository suite and compiled demo. Open a PR and use its timeline for live evidence so recording the result does not itself trigger another paid review.

Roll back by reverting this skills and documentation change. No runtime or workflow migration is necessary.
