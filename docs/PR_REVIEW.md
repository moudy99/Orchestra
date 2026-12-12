# Pull request validation and OpenCode

[Documentation index](README.md) · [Spec 003](../specs/003-pr-review/spec.md) · [Validation](../.github/workflows/check.yml) · [Reviewer](../.github/workflows/review.yml)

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
2. A separate [workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run) workflow acts only after a successful Validation PR run. GitHub loads this listener from the default branch. A new listener cannot review the PR that introduces it before merge. The separate spec-scope check verifies contribution structure.
3. The reviewer checks the repository, branch, exact head and open state. It reads changed files through the GitHub API without running PR content or accepting artifacts. Only text patches from the first 100 files within a combined 60,000-character budget are sent. It flags omitted files. A diff without usable text requires manual review.
4. The trusted job checks the pinned OpenCode binary digest. The model runs in a temporary workspace with tool permissions denied and no GitHub token. It receives the trusted prompt and untrusted patch data. Review content goes to the provider you choose, including contributions from forks. Apply Actions approval and provider spending policies accordingly.
5. The publisher checks PR state, base and head again. It posts up to eight findings as a comment-only review tied to the original commit. A marker on a bot review prevents a duplicate on the same PR and SHA. Output is advisory and can miss issues. There is no automatic approval, merge, commit, issue mutation or reply loop.

## Verify or recover

- Missing configuration produces a visible notice without a provider call. After configuring, rerun a successful PR validation on a current head or update the PR. Pushes to main do not trigger model reviews.
- A failed or cancelled validation skips review. A stale or ambiguous PR skips publication. A provider error or malformed output fails the reviewer without a false all-clear. Check model spelling, provider compatibility and account limits before retrying.
- Review logs should never contain the key or unfiltered model responses. When changing the CLI pin, verify the archive checksum and repeat a no-tools test against a local mock endpoint.
- Disable **Reviewer agent** in Actions or remove the provider secret to stop further calls. Validation remains independent.
