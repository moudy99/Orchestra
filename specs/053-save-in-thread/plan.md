# Design · The designer's save is asked in the thread (3.0, part 9)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `src/adapters/library/proposals.ts` · `saveAsked(env, attempt, reference)` reads the digest from a proposal file name or takes it as given, reviews the proposal and calls `saveProposal` with the id, the name and the parent the file holds. The checks on the document, the attempt and the digest run again there, and the library's own rules run under its lock.
- `extension/bin/orchestra-lib.ts` · the `save` command calls `saveAsked`. The helper that started the workflow is removed.
- `src/adapters/library/cli.ts`, `extension/bin/env.ts` · `startSave` is removed. `propose` prints `attempt` and `proposal`.
- Removed: `src/adapters/t3/save.ts`, `extension/bin/orchestra-save.ts`, `extension/start-save.cmd`, their build step in `cli:build` and their entries in `scripts/payload-sources.ts`.
- `scripts/setup-host.ts` is unchanged. It registers a workflow only when the build ships the file it needs and removes its own workflow files that the build no longer ships, which is how `orchestra.ts` left in part 2.
- `extension/designer.md` · sections 5 and 6 and the rules: show the plan, `propose`, ask with the question tool, `save` on the user's choice.
- `extension/interface/orchestra/OrchestraRuns.tsx` · only conducted runs. `useThreadRun.ts` is removed. A run row carries its orchestration id in place of a workflow name and tags, and `groupRuns` groups by it.
- `extension/interface/orchestra/OrchestraWindow.tsx` · the last "How to add" step.
- `scripts/setup.ts` · the first of the next steps says that only the 1.x workflow needs Labs workflows, and the refusal for an open workflow run names answering its question.

## Tests

- `tests/orchestra-save.test.ts`: the save command by file and by digest, a wrong attempt, a replay, a revision, a stale parent, a taken id, an archived orchestration and the protected starter. The tests of the workflow are removed with it.
- `tests/orchestration-library.test.ts`: a proposal starts nothing.
- `tests/orchestra-ui-logic.test.ts`: runs grouped by orchestration id.
- `tests/payload-coverage.test.ts`: the payload holds no save workflow and no start helper.
- `tests/install-extension.test.ts` already covers a build without the save workflow removing the earlier file.
