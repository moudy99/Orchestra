# Design · Runs in a folder without Git (3.0, part 5)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The rule

A run whose base is empty has no commits. `startRun` already takes the base, so no new field is needed: every rule asks `run.base`.

- `src/domain/graph-run.ts` · `advanceHead` gives a change the head `change-<n>` when the base is empty, and compares reported heads with the run's head only when there is a base.
- `src/adapters/t3/orchestra.ts` · an empty base stops the run only when the request named a base ref. The result reports an empty head and no commits, the stop text leaves the head out, and the pause card says the files are kept.

## The briefs

`headInput()` in `kinds/common.ts` builds the input every role gets about the head. With a base it is the commit, as before. Without one it says the folder is not under Git, to read the files as they are and to report head as none.

- `change.ts` · the folder rule replaces the branch rule, and the branch and commit checks are skipped.
- `inspect.ts` · the task names the files instead of `git diff`, and `changeSummary()` passes the writer's summary in place of the base commit.
- `tests.ts` · testers test the folder as it is.
- `summarize.ts` · the two checks that the branch or the project did not move are skipped.
- `requirements.ts` · the analyst is told there is no branch and no commit.
- `validate.ts` · a reported head is compared only when there is a base.

`extension/conduct.md` tells the thread what to say when the result has no branch.

## Tests

- `tests/graph-run.test.ts`: a run with no base numbers its changes and accepts any reported head through a correction round.
- `tests/run-orchestra.test.ts`: the Full Team completes in a folder with no commit with no Git check in its journal, each role's brief, and the stop when a base ref was named.
- Every existing test runs with a base, so the parity and equivalence tests show the Git path is unchanged.
