# Evidence · Dev Squad, a three-agent default team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at 66c8746 (3.4.0). Source review found that a human step auto-approves when the analyst has no open questions, that seeding installs only `full-team`, that a repeat counter exhausted on a review stops the run instead of completing it, and that the menu applies Full Team's nicknames to every built-in by role id.

## T001 to T004 · Offline

`tests/dev-squad.test.ts` compiles the shipped template, drives it through the generic engine with scripted agents and seeds a temporary library through `orchestra-lib`. It checks the three names and permissions, a single repeat (plan revisions), the Approve, Change and Stop choices with the plan as the question body, the route with and without findings, the findings in Jesse's fix brief, the plan in Gus's review brief, a revision in Walter's thread and the `confirm` placement rule. The harness now tracks the commit of any writer that reports a branch, so the second writer's commit verifies. `tests/orchestra-ui-logic.test.ts` covers the default fallback and the scoped nicknames.

## Review

A local review subagent found that the snapshot contract rejected `confirm`, which made every publish fail after seeding. It also found that approval skipped the app check, that a recheck could not see earlier findings on the conductor path, and that open findings never reached the report. On the UI side, a user's own `dev-squad` could become the default, and deleting the default reset it to Full Team. Each is fixed with a regression test. Seeding now publishes to a marked interface folder in the test. `keep` on `task` and `summarize` was dropped: the conductor does not reuse those threads, and it would have disabled model fallback for read-only roles.

## T005 · Checks

`npm run check`: 847 tests, 844 passed and 3 skipped (no local T3 checkout, Windows symlinks and the lock test). These are source and simulated results. No host was involved.

A second review confirmed all fixes and found no blocker. It noted that the menu said "asked only when the analyst has open questions" for Dev Squad, and that a `fix` verdict with no findings would leave the recheck empty. The menu now shows the plan approval for a route with `confirm`, and an empty `fix` verdict is retried. Opening an orchestration's details exposed a missing import that the repository's interface type check (which covers only `logic.ts`) could not catch. The patched T3 0.1.17 web app shows no type errors in Orchestra or the patched host files. The 14 errors listed all come from T3's own sources under the ad hoc compiler run.

## T006 · Live

2026-12-20 · Authorized run on the owner's T3 Code 0.1.17. Backed up the trusted frontend, the library and the registration pointer to the local Orchestra Backups folder, installed 3.5.0 with `install --yes`, built the button from the installed sources and staged it into both frontend folders with `index.html` last. Doctor showed 3.5.0 registered and eight orchestrations. The library snapshot listing Dev Squad was published to both folders.

Sent the composer's exact call for `dev-squad@1` into a new thread on a disposable Git project. The conductor dispatched "Walter White (Planner) · plan". Walter asked one real question (whether to add a `package.json`). After the answer, a second planner returned the revised plan, and the thread asked "Approve the Orchestra plan" with Approve, Revise and Stop. After approval, Jesse committed on `orchestra/e8512cef7bbc`, Gus reviewed with no findings and wrote the report, and the run completed about eight minutes after the call, including both waits for answers. The branch changed only `math.js` and `math.test.js`. The live run did not exercise the correction round, which is covered offline. On the conductor path a revision starts a new planner subagent that receives the earlier plan and observations, not the same thread.
