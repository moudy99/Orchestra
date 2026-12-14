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
2. PRs also require `scope`. One [listener](../.github/workflows/review-agent.yml) serializes review and writes per head after Validation passes.
3. The reviewer checks the repository, branch, exact head and open state. It reads changed files through the GitHub API without running PR content or accepting artifacts. Only text patches from the first 100 files within a combined 60,000-character budget are sent. It flags omitted files. A diff without usable text requires manual review.
4. The trusted job checks the pinned OpenCode binary digest. The model runs in a temporary workspace with tool permissions denied and no GitHub token. It receives the trusted prompt and untrusted patch data. Review content goes to the provider you choose, including contributions from forks. Apply Actions approval and provider spending policies accordingly.
5. The publisher rechecks the head and posts up to eight findings. Only a complete verified bot review for this base and head can pass.

Leave `REVIEW_TIMEOUT_MINUTES` unset for GitHub runner limits. An optional positive duration stops OpenCode and fails the gate. Cancel stalled runs before rerunning Validation.

## Merge requirements

Require a PR and Actions checks `verify (ubuntu-latest)`, `verify (windows-latest)`, `scope` and `Orchestra / published review` on main. MEDIUM or higher blocks. LOW, SUGGESTION or no findings permit **WE CAN MERGE NOW**.

`AUTO_MERGE_ENABLED=true` enables [rebase](../.github/workflows/merge.yml) for non-draft owner PRs within this repository targeting main. Apply `agent:paused` before review. GitHub pins the head. Label and review changes after the final check cannot recall a merge. To resume, remove the label and rerun Validation.

## Optional implementer

Keep `IMPLEMENTER_ENABLED=false`. For an authorized [trial](../.github/workflows/implement.yml), set `IMPLEMENTER_MODEL=gemini-4-neon`, `GEMINI_API_KEY` and `REPAIR_PUSH_TOKEN` (this repo, Contents read/write, no workflow edits). Require exact edits for all blocking IDs. Stop after three repair commits. DONE still needs fresh validation and review.

## Verify or recover

Pin the inspected owner SHA in `REVIEW_BOOTSTRAP_SHA` only until the first rebase.

- Missing configuration produces a visible notice without a provider call. After configuring, rerun a successful PR validation on a current head or update the PR. Pushes to main do not trigger model reviews.
- A failed or cancelled validation skips review. A stale or ambiguous PR skips publication. A provider error or malformed output fails the reviewer without a false all-clear. Check model spelling, provider compatibility and account limits before retrying.
- Review logs should never contain the key or unfiltered model responses. When changing the CLI pin, verify the archive checksum and repeat a no-tools test against a local mock endpoint.
- When the provider stays unavailable, such as at a usage limit, the owner can run [Skip review](../.github/workflows/skip-review.yml) with the PR number and a reason: `gh workflow run skip-review.yml -f number=N -f reason="provider usage limit"`. It passes `Orchestra / published review` on the current head of an open same-repository PR into main, with the reason in the check summary. No review is published and nothing merges automatically, so check the diff yourself and merge with `gh pr merge N --rebase`. A new push needs a fresh review or another skip.
- To halt writes, disable both variables and cancel active jobs. For a failed reviewer, restore the publisher and rerun Validation.
