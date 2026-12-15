# Design · Conduct a run from the thread (3.0, part 1)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The 3.0 route

1. **044 (this spec):** the conductor command and `conduct.md`, proven with a hand-sent call.
2. **045:** the composer sends the call to `conduct.md`, the installer ships `orchestra-run`, and the 2.0 run workflow is no longer registered. The 1.x workflow for starting without the button is left for the owner to decide.
3. **046:** the interface drops the notices, the question card, the approval buttons and their T3 patches. The Orchestra window is redesigned and reads run details and times from the journal.
4. **047:** release 3.0.0. 2.0.2 stays the rollback: tag `v2.0.2`, branch `release/2.0`, npm `@moudy99/orchestra@2.0.2`.

## Reusing the engine

The 2.0 engine (`src/adapters/t3/orchestra.ts` and `kinds/`) is a generator over an abstract `Runtime`. T3's workflow runtime is one implementation. `src/adapters/conductor/runtime.ts` is a second:

- `step` runs its effect once and journals the result.
- `agent.try` and `ask` return the journaled result, or suspend the replay with what they wait for.
- `Effect.all` collects every suspension, so parallel agents are issued together.
- `stop` ends the replay with a reason.

The engine is not changed, except that a failed tester now holds the run like any other failed agent instead of throwing. Each command loads the journal, replays, and reports where the replay stopped.

## Files

- `src/adapters/conductor/shape.ts`: the result schema as plain data. It describes the JSON for the agent, checks a result, and finds the JSON in a reply.
- `src/adapters/conductor/runtime.ts`: the journal runtime.
- `src/adapters/conductor/journal.ts`: the journal, the reply types and the replay, with the thread-mode approval.
- `src/adapters/conductor/instruct.ts`: a pending agent or question as an instruction, and the task file.
- `src/adapters/conductor/judge.ts`: whether a thread may answer a step.
- `src/adapters/conductor/conduct.ts`: `start`, `submit` and `answer` over ports for the host, the journal store, the task files and the thread reader.
- `extension/bin/orchestra-run.ts`: the composition root. Journals and task files live under `data\runs`. Threads are read with `t3 thread show <id> --json`.
- `extension/conduct.md`: the conductor's instructions.

## Trust

The main thread's model passes only a thread id. Orchestra reads the result, the model and the parent from T3, so a conductor that only follows or misreads its instructions cannot invent a result or swap a model. These checks are not a security boundary: the conductor runs with the user's own shell, so one that set out to cheat could message a finished subagent, edit the run file or replace the T3 command. It can also stop conducting, and it relays the user's answers, so "only a person can approve" now rests on the conductor asking. The spec says so.

## Security

- The ticket and the thread id are checked against strict patterns before they reach a path or a command line. The thread id reaches `cmd.exe` through an environment variable, so a `%NAME%` inside it is never expanded.
- The command takes no free text: a reason comes from a file of at most 64 KiB.
- One lock file per run serialises its commands. It holds the owner's process id, so a lock left by a killed command is taken over at once, and any lock older than five minutes is taken over too. A command that waits 90 seconds answers `busy`.
- A scope question that was already put to the user is never approved by the thread's mode afterwards.
- The command reads the whole subagent thread, so the task message is found however long the agent worked.
- Task files and journals are written only under Orchestra's own data folder.
- The request file is read by the existing reader: regular file, no links, at most 128 KiB, hash checked.
