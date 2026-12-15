# Spec · Agent mode, main-thread notices and per-thread switch (2.0.1)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Found by the first live runs of 2.0.0 in the throwaway repository. A patch release.

## Why

In the first live 2.0.0 run, the analyst blocked for eight minutes on a shell approval in its own thread, and the main thread showed nothing. Read-only agents always ran in `approval-required`, whatever the thread's mode. The owner also found four interface problems. The notices were wider than the thread and slid to the end of it. A retried step was announced twice. The Orchestra switch turned on for every thread at once. Runs in the Orchestra window were titled with the request instead of the thread.

## User stories

- **US1** · As the owner, a run's read-only agents work in my thread's mode. A strict thread stays strict. If a read-only agent changes the project folder anyway, the run pauses for me.
- **US2** · As the owner, when an agent of the run asks for an approval or has a question, the main thread says which agent and why. I can approve or decline there, or open the agent's thread.
- **US3** · As the owner, the run's notices sit under the Orchestra call at the thread's width, and a retried step is announced once.
- **US4** · As the owner, turning Orchestra on in one thread leaves my other threads as they were.
- **US5** · As the owner, a run in the Orchestra window carries the title of the thread it ran in.
- **US6** · As someone on 2.0.0, upgrading to 2.0.1 replaces my workflow files without calling them foreign.

## Acceptance

1. The call carries `orchestra-mode v1 · <mode>` when the composer knows the thread's mode, and `call.md` copies it into the request as `runtimeMode`. Read-only agents run in that mode. They run in `approval-required` when it is absent.
2. Each read-only step is wrapped by two journaled Git fingerprints: HEAD and branch, status including untracked files, the tracked diff, and the hashes of untracked files. If they differ, the run is held with "`<role>` may only read, but the project folder changed while it ran", and the person chooses Retry or Stop.
3. An agent thread of the run that waits for an approval shows "`<agent>` asks to …" in the main thread, with the request, Approve, Decline and Open thread. One that waits for an answer shows "`<agent>` has a question for you" with Open. Both disappear once the run ends.
4. The notices render under the call message, in the timeline's lane. Consecutive identical start notices merge. A stopped run links to the last failed agent's thread.
5. The switch is stored per thread (or per draft).
6. The Orchestra window titles a run with its thread's current title, falling back to the run's own title.
7. An `orchestra.ts` shim written by 2.0.0 counts as Orchestra's own and is replaced. Any other change still refuses the install.

## Out of scope

- Answering an agent's question inline: the notice opens its thread.
- Titles on T3's own Workflows page, which T3 fixes when the run starts.
- A sidebar indicator. Waiting on the owner's screenshot of the icon they mean.
