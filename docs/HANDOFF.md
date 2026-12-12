# Project handoff

**For an implementation agent** · Start with [the blueprint](IMPLEMENTATION.md) and [the first pull request](implementation/build.md). The reference transactions and interfaces are design examples. Preserve the offline demo and do not install a second execution owner.

**Baseline · 2026-12-12** · Project setup and offline Full Team reference. The official T3 installation remains untouched. See [the full plan](FULL_PLAN.md) and [documentation](README.md).

**Planning branch · `docs/orchestra-product-plan`** · Read [the product boundaries](FULL_PLAN.md#product-boundaries) and [W01–W15 with A01–A25](DELIVERY.md). This is a pre-specification roadmap. No new spec number is reserved. The packaged desktop and server manifests both reported 0.1.15. The actual connected server, composer registration, human approval and workflow retry semantics still require the [host proof](FULL_PLAN.md#host-proof).

**Next step** · Run `git status --short --branch` and read [001 T003](../specs/001-t3-integration/tasks.md). Capture the connected server and compare it with the matching source before the disposable-profile experiment. Independently, W02 can start with rejecting approval of a superseded draft in a fixture. Keep the installed host unchanged.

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

**003-pr-review and 005-review-skills** · [PR 5's published GLM review](https://github.com/moudy99/Orchestra/pull/5#pullrequestreview-6309168671) confirmed the provider and exact revision after both validation jobs. See [the operations guide](PR_REVIEW.md). This CI result provides no evidence about the product's own model execution.

**004-workflow-guide** · The offline walkthrough illustrates decisions with synthetic data. Keep its score threshold, roles and route in sync with the Full Team template. Test keyboard operation, mobile width and both sides of each gate.

**006-review-gate** · [Progress](../specs/006-review-gate/progress.md) records the live blocked review. Verify publication after both builds and scope, then remove the pin after rebase. Keep Neon disabled pending an authorized trial. See the [operator guide](PR_REVIEW.md).
