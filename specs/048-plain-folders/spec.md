# Spec · Runs in a folder without Git (3.0, part 5)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The fifth part of Orchestra 3.0, after [conducted runs in the window](../047-runs-in-window/spec.md).

## Why

A run stopped before any agent started when the project folder was not a Git repository: "The project has no commit to start from." The owner asked a Quick Fix to create a text file in an empty folder and got that stop: "why the orch use the worktree and commit" and "when i ask something like this it should work direct".

The engine needed a commit because it checks the writer by its commit on the run branch and pins reviewers and testers to that commit. In a folder with no commit none of that exists, so the run now works on the folder's files directly.

## User stories

- **US1** · As the owner, a request in a folder that is not under Git, or in a repository with no commit yet, runs the same team and makes the change in the folder's files.
- **US2** · As the owner, in a Git repository nothing changes: the writer commits on the run branch and every check on that commit stays.

## Acceptance

1. A project with no commit starts the run instead of stopping. A request that names a base ref still stops when that ref has no commit.
2. In such a run the writer is told the folder is not under Git and that it must not create a repository, a branch or a commit. It names every file it created, changed or deleted in its summary.
3. The engine numbers each change itself (`change-1`, `change-2`) and accepts whatever head the agents report. It makes no Git check on the writer's result or before the final report.
4. The reviewer is told to read the files the implementer names and receives the implementer's summary. Testers test the folder as it is. The analyst is told there is no branch and no commit and not to ask about Git.
5. The result of such a run carries an empty branch, an empty head and no commits. The thread says the change is in the folder's files with no commit, and the run's details show no branch or commit line.
6. A run in a project with a commit sends the same briefs and makes the same checks as before.

## Limits

- Nothing proves that the writer changed a file. In a Git repository a missing commit holds the run; here the reviewer and the testers are the check.
- The guard that holds a run when a read-only agent changed the folder compares Git states, so it sees nothing in a folder without Git.
- A folder inside another repository is that repository to Git, so it runs as a Git project.

## Out of scope

- Runs without commits in a Git repository. That is the owner's decision and is not made here.
- The 1.x `orchestra-full-team` workflow, which still needs a commit.
- The README and the release.
