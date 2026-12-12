# Pull request validation and OpenCode

[Documentation index](README.md) · [Spec 003](../specs/003-pr-review/spec.md) · [Validation](../.github/workflows/check.yml) · [Reviewer](../.github/workflows/review-agent.yml) · [Publisher](../.github/workflows/review.yml)

## Contributor skills

| Question | Codex | Claude Code |
| --- | --- | --- |
| Did this revision get a review? | [`$orchestra-review-diagnosis`](../.agents/skills/orchestra-review-diagnosis/SKILL.md) | [`/orchestra-review-diagnosis`](../.claude/skills/orchestra-review-diagnosis/SKILL.md) |
| Which findings still apply? | [`$orchestra-review-triage`](../.agents/skills/orchestra-review-triage/SKILL.md) | [`/orchestra-review-triage`](../.claude/skills/orchestra-review-triage/SKILL.md) |

Give the assistant the PR URL. Diagnosis checks the separate reviewer run and the bot review on the exact revision. Triage compares each finding with the current code. Both skills run in the contributor's assistant. The GitHub reviewer reads its own [prompt](../.github/review/prompt.md).

## Configure once

In **Settings → Secrets and variables → Actions**, add the following repository values. Never put a key in a PR, log, prompt or checked-in file.

| Name | Kind | Value |
| --- | --- | --- |
| `PROVIDER_KEY` | Secret | API key for the selected provider |
| `MODEL` | Variable | OpenCode identifier in `provider/model` format |
| `BASE_URL` | Optional variable | Trusted HTTPS API endpoint. Leave blank for a catalog provider's default. Required for `custom/model` |

Choose a valid model from the [OpenCode provider catalog](https://opencode.ai/docs/providers/). For an OpenAI-compatible gateway use `custom/your-model-id` with its chat API base such as `https://gateway.example.com/v1`. For a catalog model use its real ID and a matching provider key. The selected provider must support API-key authentication. Custom endpoints use the OpenAI-compatible package. A key alone cannot translate protocols. Use a narrowly scoped key, restrict spend and only choose a trusted endpoint. Repository maintainers control these settings.

## What actually runs

1. Validation runs on opened, updated, reopened and ready-for-review PRs, and pushes to main. Both Ubuntu and Windows run `npm ci --ignore-scripts`, `npm run check`, `npm run build` and `node dist/scripts/demo.js`. This builds the TypeScript application that exists today. There is no desktop installer build yet.
2. The [workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run) listener runs from the default branch after Validation or Spec scope completes. The reviewer waits until both validation jobs and scope have passed on the same commit. Runs for the same head are serialized.
3. The reviewer checks the repository, branch, exact head and open state. It reads changed files through the GitHub API without running PR content or accepting artifacts. Only text patches from the first 100 files within a combined 60,000-character budget are sent. It flags omitted files. A diff without usable text requires manual review.
4. The trusted job checks the pinned OpenCode binary digest. The model runs in a temporary workspace with tool permissions denied and no GitHub token. It receives the trusted prompt and untrusted patch data. Review content goes to the provider you choose, including contributions from forks. Apply Actions approval and provider spending policies accordingly.
5. The publisher rechecks the PR and posts up to eight numbered findings as a comment-only review. The gate checks the bot identity, published state, exact head and versioned decision for this base. Review reruns can reuse the same report. A new head, changed base or old report format needs a fresh review.

The reviewer has no custom job or CLI timeout. GitHub runner limits still apply. For `zai-coding-plan/glm-5.3` the publisher asks for low reasoning effort and JSON output. Invalid or incomplete results still block merging.

## Merge requirements

Require a PR and four GitHub Actions checks on main. The checks are `verify (ubuntu-latest)`, `verify (windows-latest)`, `scope` and `Orchestra / published review`. Windows and Ubuntu are separate jobs. The last check appears on the PR commit, links to the reviewer run and stays in progress until the bot report is verified. The listener runs on main. Its own success cannot clear a blocking finding.

| Review | Status | Action |
| --- | --- | --- |
| Empty, LOW or SUGGESTION only | Success | **WE CAN MERGE NOW** |
| Any MEDIUM, HIGH or CRITICAL | Failure | Push a fix and repeat the checks |
| Missing, partial, stale or invalid | Blocked | Resolve the cause before retrying |

Only non-draft PRs by the repository owner from the same repository into main qualify for automatic writes. Add `agent:paused` before review to keep a PR open. Removing the label alone does not resume automation. Rerun Validation. The label stops automatic writes, while branch rules govern manual merges.

Set the Actions variable `AUTO_MERGE_ENABLED=true` to let the [merge workflow](../.github/workflows/merge.yml) recheck the published review ID, checks, PR state and label, then rebase the exact head with normal GitHub permissions. A comment containing the verdict cannot trigger a merge. Reviewers can miss defects. Pause sensitive changes for manual inspection.

## Optional implementer

Keep `IMPLEMENTER_ENABLED=false` for the initial rollout. A contributor must push corrections. No implementation secrets are needed in this mode.

Before an authorized trial, confirm [Antigravity CLI authentication](https://antigravity.google/docs/install/?tab=cli) and model access for `IMPLEMENTER_MODEL=gemini-4-neon`. The [repair workflow](../.github/workflows/implement.yml) expects separate Actions secrets `GEMINI_API_KEY` and `REPAIR_PUSH_TOKEN`. Scope the latter to this repository with Contents read/write and no workflow editing permission. A separate token allows new PR checks to run after a fix [without the default token's workflow approval restriction](https://docs.github.com/en/actions/concepts/security/github_token).

When explicitly enabled, the implementer receives blocking IDs, the review and eligible changed text files. It can propose replacements in existing source, test, script, documentation, spec and template files. It cannot update workflows. Unique replacements must cover every blocking ID. Unsupported files, excessive input, ineffective changes or three consecutive repair commits require human intervention. The publisher updates the same branch without force and posts DONE with the fix commit. Validation runs on the new commit in the normal unprivileged workflow. Only a new independent review can clear it.

## Verify or recover

During initial rollout only, a maintainer can pin an independently inspected owner commit in the repository variable `REVIEW_BOOTSTRAP_SHA`. Validation invokes the same publisher for that exact same-repository PR head after both builds. The publisher verifies scope too. It has no merge or repair job. Remove the variable after landing. Normal reviews run from main.

- Missing configuration produces a visible notice without a provider call. After configuring, rerun a successful PR validation on a current head or update the PR. Pushes to main do not trigger model reviews.
- A failed or cancelled validation skips review. A stale or ambiguous PR skips publication. A provider error or malformed output fails the reviewer without a false all-clear. Check model spelling, provider compatibility and account limits before retrying.
- Review logs should never contain the key or unfiltered model responses. When changing the CLI pin, verify the archive checksum and repeat a no-tools test against a local mock endpoint.
- Set both automation variables to false and cancel in-flight write jobs to halt automatic updates. Disabling the reviewer stops new reviews and leaves new heads blocked. Restore the reviewer and rerun Validation to recover. Before reverting the status publisher, remove only its required status from the ruleset so the rollback PR can pass the remaining checks.
