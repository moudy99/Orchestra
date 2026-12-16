# Design · Runs in a folder without Git (3.0, part 5)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The rule

A run whose base is empty has no commits. `startRun` already takes the base, so no new field is needed: every rule asks `run.base`.

- `src/domain/graph-run.ts` · `advanceHead` gives a change the head `change-<n>` when the base is empty, and compares reported heads with the run's head only when there is a base.
- `src/adapters/git/head.ts` · `insideRepository` looks for `.git` in the folder and its parents without calling Git, so a Git failure is never read as a plain folder. It reaches the engine as the optional host port `repository`, and a host without it counts as a repository.
- `src/adapters/t3/orchestra.ts` · an empty base stops the run when the request named a base ref or the folder is under Git. The answer is recorded as the step `repository`, which only a run with an empty base takes. The result reports an empty head and no commits, the stop text leaves the head out, and the pause card says the files are kept.

## The briefs

`headInput()` in `kinds/common.ts` builds the input every role gets about the head. With a base it is the commit, as before. Without one it says the folder is not under Git, to read the files as they are and to report head as none.

- `change.ts` · the folder rule replaces the branch rule, the branch and commit checks are skipped, and each round's summary is added to the earlier ones.
- `inspect.ts` · the task names the files instead of `git diff`, and `changeSummary()` passes the writer's summary in place of the base commit.
- `tests.ts` · testers test the folder as it is.
- `summarize.ts` · the two checks that the branch or the project did not move are skipped, and the reporter gets the writer's summaries.
- `requirements.ts` · the analyst is told there is no branch and no commit.
- `validate.ts` · a reported head is compared only when there is a base.

`extension/conduct.md` tells the thread what to say when the result has no base.

## Tests

- `tests/graph-run.test.ts`: a run with no base numbers its changes and accepts any reported head through a correction round.
- `tests/run-orchestra.test.ts`: the Full Team completes in a folder outside Git with no Git check in its journal, every role's brief, a correction round, a failed writer, the stop for a repository whose commit cannot be read or a named base ref, and `insideRepository` on real folders.
- `tests/conduct-thread.test.ts`: the same run conducted from the thread, and its published view.
- Every existing test runs with a base, so the parity and equivalence tests show the Git path is unchanged.
