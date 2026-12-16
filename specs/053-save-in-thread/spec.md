# Spec · The designer's save is asked in the thread (3.0, part 9)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The ninth part of Orchestra 3.0, after [its eighth part](../051-designer-and-next-run/spec.md). It is part of release 3.0.0.

## Why

The designer still filed its proposal to the `orchestra-save` workflow, so the Save question appeared in the Orchestra window under Runs › Designer saves, drawn by T3 Code's workflow feed. In 2.0.2 Orchestra's own card also showed it in the thread, and 3.0 removed that card with the run workflow, which left the window as the only place. The owner, on 2026-12-16: "it show cnfrimation in the workflow page in the old style … instead of the t3's approval" and "i need to remove the fullllll code aksing in the work flow .. so there is no way to show sometihng like this there".

## User stories

- **US1** · As the owner, when the designer has a finished design the thread asks me whether to save it, with T3 Code's question card.
- **US2** · As the owner, no Orchestra question can appear in the Orchestra window any more.

## Acceptance

1. `orchestra-lib propose` writes the proposal and prints its attempt and its file. It starts nothing.
2. `orchestra-lib save <attempt> <proposal>` saves that proposal. It takes the proposal's file or its digest and repeats the checks on the document. It refuses a document that changed, an attempt that does not match, a taken id, a stale parent, a name that differs from the edited orchestration's, the protected starter and an archived orchestration, as the workflow did. The id, the name and the parent are read from the proposal file.
3. The designer's instructions tell the thread agent to show the plan, file the proposal, ask "Save the orchestration …?" with its normal question tool offering `save` and `discard`, and run `save` only after the user chose `save` for that proposal in the thread.
4. The package ships no save workflow: `bin/orchestra-save.mjs`, `start-save.cmd` and the workflow's source are removed. Installing this build registers no `orchestra-save` workflow and removes the `orchestra-save.ts` an earlier build wrote.
5. The Orchestra window's Runs tab lists conducted runs only. The code that listed T3 workflow runs, showed their feed with its question card and cancelled them is removed, with the "Designer saves" group.
6. The window's "How to add" steps and both READMEs say that Save is chosen in the thread.

## Limits

- The thread's agent passes the user's choice to Orchestra, so Orchestra cannot check that the choice was the user's. Before, only an answer from the T3 Code app counted. This is the rule every question of a 3.0 run already follows.
- Saves and runs made by earlier builds are no longer listed in the Orchestra window. They stay in T3 Code's own Workflows page.
- A Save question of an earlier build that is still open blocks the install when T3 Code lists it, like any open Orchestra workflow run. Answer it first.
- The proposal's digest covers its document only. Whoever can write the proposals folder can change the id or the name before the save, and could as well write the library itself.
- The installer still knows the names `orchestra.ts` and `orchestra-save.ts`, so that it can remove them and refuse while their runs are open.
- The 1.x `orchestra-full-team` workflow is unchanged. Its questions are T3 Code workflow questions, and it runs only from the line the installer prints.

## Out of scope

- Removing the 1.x workflow.
