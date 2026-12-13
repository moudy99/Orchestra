# Project handoff

**Baseline · 2026-12-12** · Project setup and offline Full Team reference. The official T3 installation remains untouched. See [the full plan](FULL_PLAN.md) and [documentation](README.md).

| Work | Branch | Next action |
| --- | --- | --- |
| Integration feasibility | `001-t3-integration` | Check matching host tags and confirm stock composer capabilities |
| Role library | `002-full-team` | Role library checked offline. Next verify host prompt support through spec 001 |
| Next feature | [Spec register](../specs/README.md) | Check open PRs before allocating the next number |

## Resume

1. Run `git status --short --branch` and `git log -3 --oneline`. Inspect uncommitted work and the current branch's progress log.
2. Run `npm ci --ignore-scripts`, `npm run check` and `npm run demo`. The synthetic run exercises one review correction and one bug correction.
3. Use [developer setup](DEVELOPMENT.md) to select an existing spec. Check requirements, tasks, progress and evidence. Update the affected reference before handing off.
4. Keep each spec in its own branch and PR. Agent commits use Moudy-Agent alone without model attribution.

**Unverified** · Live agents, actual system prompt support, provider limits, approval identity, streaming, real Git effects by the product, persistence, automatic composer integration and desktop installation.

**003-pr-review and 005-review-skills** · See [the operations guide](PR_REVIEW.md). On branch `005-review-skills`, verify the current PR head against the published bot review after Validation. Check the separate Reviewer agent run if a report is missing. Local tests cannot confirm a provider response. Record live evidence on the PR to avoid triggering an extra review.

**004-workflow-guide** · The offline walkthrough illustrates decisions with synthetic data. Keep its score threshold, roles and route in sync with the Full Team template. Test keyboard operation, mobile width and both sides of each gate.

**006-review-gate** · [Progress](../specs/006-review-gate/progress.md) records the live blocked review. Verify publication after both builds and scope, then remove the pin after rebase. Keep Neon disabled pending an authorized trial. See the [operator guide](PR_REVIEW.md).

**007-approve-scope** · [Scope](../specs/007-approve-scope/spec.md) · [Start at T001](../specs/007-approve-scope/tasks.md) · [Prerequisites](../specs/007-approve-scope/progress.md). Rebase on current main before implementation.
