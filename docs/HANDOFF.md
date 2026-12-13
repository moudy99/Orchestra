# Project handoff

**Current work · 2026-12-13** · On the local catalog branch [start here](SPEC_HANDOFF.md). [007–056](../specs/QUEUE.md) are prepared feature branches with open implementation tasks. The first offline step is [007 T001](../specs/007-approve-scope/tasks.md). Continue the [001 experiments](../specs/001-t3-integration/proof-matrix.md) independently. Do not submit this combined reading copy.

**Specification review · 2026-12-13** · Verified 50 isolated feature branches based on a4d9c4d and their 500 matching catalog files. The queue covers W01a–W15a across 31 plan entries and A01–A25. Checked Spec Kit prerequisites, 250 requirement mappings, 600 open tasks and local references. All 42 existing tests, build and both demos passed. This verifies the draft structure and existing code. Product acceptance tests remain to be written by the implementation branches.

**For an implementation agent** · Read [the product plan and spec breakdown](FULL_PLAN.md#specification-backlog), [blueprint](IMPLEMENTATION.md), [coding rules](implementation/coding.md) and [worked Spec Kit example](implementation/build.md#worked-decomposition-of-w02a). The reference transactions and interfaces are design examples. Preserve the offline demo and do not install a second execution owner.

**Baseline · 2026-12-12** · Project setup and offline Full Team reference. The official T3 installation remains untouched. See [the full plan](FULL_PLAN.md) and [documentation](README.md).

**Planning branch · `docs/orchestra-product-plan`** · Read [the product boundaries](FULL_PLAN.md#product-boundaries) and [W01–W15 with A01–A25](DELIVERY.md). The roadmap precedes the 50 local drafts. Numbers 007–056 are now allocated locally. The packaged desktop and server manifests both reported 0.1.15. The actual connected server, composer registration, human approval and workflow retry semantics still require the [host proof](FULL_PLAN.md#host-proof).

**Planning verification · 2026-12-13** · Checked the order of 31 backlog entries across 15 work packages and coverage of A01–A25. The example TypeScript compiled, the approval and score examples ran on fixtures, and the 14-table SQLite draft opened in memory with clean integrity and foreign-key checks. The planning branch passed 26 tests, build and both demos before incorporating the review gate. These checks establish design consistency only.

**Next step** · Run `git status --short --branch` and read [001 T003](../specs/001-t3-integration/tasks.md). Capture the connected server and compare it with the matching source before the disposable-profile experiment. Independently, W02a can start with rejecting approval of a superseded draft in a fixture. Keep the installed host unchanged.

| Work | Branch | Next action |
| --- | --- | --- |
| Integration feasibility | `001-t3-integration` | Check matching host tags and confirm stock composer capabilities |
| Role library | `002-full-team` | Role library checked offline. Next verify host prompt support through spec 001 |
| Next feature | [Spec register](../specs/README.md) | Use the existing draft for the selected feature |

## Resume

1. Run `git status --short --branch` and `git log -3 --oneline`. Inspect uncommitted work and the current branch's progress log.
2. Run `npm ci --ignore-scripts`, `npm run check` and `npm run demo`. The synthetic run exercises one review correction and one bug correction.
3. Use [developer setup](DEVELOPMENT.md) to select an existing spec. Check requirements, tasks, progress and evidence. Update the affected reference before handing off.
4. Keep each spec in its own branch and PR. Agent commits use Moudy-Agent alone without model attribution.

**Unverified** · Live agents, actual system prompt support, provider limits, approval identity, streaming, real Git effects by the product, persistence, automatic composer integration and desktop installation.

**003-pr-review and 005-review-skills** · [PR 5's published GLM review](https://github.com/moudy99/Orchestra/pull/5#pullrequestreview-6309168671) confirmed the provider and exact revision after both validation jobs. See [the operations guide](PR_REVIEW.md). This CI result provides no evidence about the product's own model execution.

**004-workflow-guide** · The offline walkthrough illustrates decisions with synthetic data. Keep its score threshold, roles and route in sync with the Full Team template. Test keyboard operation, mobile width and both sides of each gate.

**006-review-gate** · [PR 6](https://github.com/moudy99/Orchestra/pull/6) merged after all four required checks passed. The bootstrap pin was removed and automatic rebase enabled. Verify the first normal post-bootstrap review on the next eligible PR. Keep Neon disabled pending an authorized trial. See [progress and follow-ups](../specs/006-review-gate/progress.md).
