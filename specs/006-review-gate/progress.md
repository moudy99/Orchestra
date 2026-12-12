# Evidence · Review gate

[Spec](spec.md) · [Plan](plan.md) · [Tasks](tasks.md)

- 2026-12-12 · T001 · Live. [PR 5](https://github.com/moudy99/Orchestra/pull/5) passed Windows, Ubuntu and scope and received a [published GLM review](https://github.com/moudy99/Orchestra/pull/5#pullrequestreview-6309168671). This supersedes the old configuration skip. Verified the initial three required checks on main. Next add the trusted status.
- 2026-12-12 · T002 · Simulated. Node tests under .github/review verify blocked, clear, failed, partial, stale and paused routes. PR 5 carries the live agent:paused label. Next check the repair boundary.
- 2026-12-12 · T003 · Simulated. Replacement and retry tests pass. Verified the pinned Linux archive digest and configured IMPLEMENTER_ENABLED=false. No Neon request or fix push. Next run the full local checks.
- 2026-12-12 · T004 · Local. Spec Kit prerequisites, actionlint, npm run check (40 tests), demo, build and compiled demo passed. Next verify the bootstrap PR.
- 2026-12-12 · T005 · Live. The two legacy reviewer attempts on 169ceee failed at the eight-minute limit. With the fourth check required, GitHub reported blocked. The new publisher attaches a check run to the PR head and allows 15 minutes for OpenCode. Next verify the pinned rollout.
- 2026-12-12 · T005 · [3fb1438](https://github.com/moudy99/Orchestra/actions/runs/48915443787/job/150441359638) timed out during OpenCode. No report was published and the required check failed. Removed both custom reviewer deadlines and requested low effort and JSON from GLM 5.3. Verify the new revision in Actions.
- 2026-12-12 · T005 · [Review](https://github.com/moudy99/Orchestra/pull/6#pullrequestreview-6309710222). REV-001/002 use one validation workflow and wait for scope. REV-003 tests checks on page two. REV-004 retains platform limits per owner choice and documents cancellation. Next verify fresh review.
