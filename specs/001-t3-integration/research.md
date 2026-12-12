# Integration evidence

Baseline recorded 2026-12-12. Recheck release tags before making a support claim.

| Surface | Evidence | Interpretation |
| --- | --- | --- |
| Local desktop | Windows executable reported 0.1.14.0. No custom frontend menu strings were found in its packaged desktop archive | Inspection only. No profile changed |
| Stable baseline | [v0.1.15](https://github.com/pingdotgg/t3code/releases/tag/v0.1.15) was published before [PR 51214](https://github.com/pingdotgg/t3code/pull/51214) | Do not assume the new menu is present |
| Stock composer | [Controls](https://github.com/pingdotgg/t3code/blob/v0.1.14/apps/web/src/components/chat/ComposerControlsBar.tsx) and [option rendering](https://github.com/pingdotgg/t3code/blob/v0.1.14/apps/web/src/components/chat/ComposerModelEffort.tsx) | No documented arbitrary composer contribution point identified so far. Live proof pending |
| ACP | [Setup](https://github.com/pingdotgg/t3code/blob/v0.1.14/docs/user/providers-acp.md) and [option mapping](https://github.com/pingdotgg/t3code/blob/v0.1.14/packages/provider-acp/src/server/sessionConfig.ts) | Supports provider registration, commands and choices. Does not establish a global button |
| Workflows | [Labs](https://github.com/pingdotgg/t3code/blob/v0.1.14/docs/user/workflows.md) and [authoring](https://github.com/pingdotgg/t3code/blob/v0.1.14/skills/t3-workflows/SKILL.md) | Candidate execution owner with separate agent threads, typed results and durable steps. Verify actual failure classification, approval, file access and event visibility |
| Trusted frontend | [Nightly documentation](https://github.com/pingdotgg/t3code/blob/v0.1.16-nightly.20261211.6081/docs/user/custom-frontends.md) | Can load a different frontend with user trust. Fails the unchanged-frontend criterion by design |

## Next evidence record

For each experiment capture date, version and source tag, profile type, hypothesis, supported method, exact steps, expected behavior, observed result, redacted trace reference, rollback outcome and affected FR IDs. Classify each result as observed, source-only, unsupported, blocked or unknown. Record the minimum additional consent and the update burden separately.

**Open decision** · No integration strategy has yet demonstrated the requested automatic button in the original frontend. Continue independent core development while retaining this as an explicit product risk.
