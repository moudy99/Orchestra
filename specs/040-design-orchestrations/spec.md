# Spec · Designing orchestrations through chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Phase 7 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md). Covers R8 (`/add-orch`), R9 (`/edit-orch`) and R10 (any agents and any route).

## Why

Every orchestration today comes from the starter or from a hand-written document. The owner asked to create and change one in a conversation, with the agents, models and feedback loops described in plain words, without editing JSON.

## User stories

- **US1** · As the owner, I type `/add-orch` and describe what I want, answer a short interview, read a plain proposal and say yes. Only then does the orchestration exist.
- **US2** · As the owner, I type `/edit-orch <id>`, describe the change, see only what changes, and say yes.
- **US3** · As the owner, nothing is ever saved without my yes in the thread and a person's **Save** click in the app.
- **US4** · As the owner, a designer call never starts a run of an orchestration, even when Orchestra is on in that thread.
- **US5** · As the owner, a document the compiler refuses is never saved, and the designer tells me what is wrong in plain words.

## Acceptance scenarios

1. **Add** · `/add-orch a coder and a reviewer that loops back up to 3 times on a score above 5`. The composer sends a designer call message, the agent interviews, drafts, checks, proposes, and saves only after the thread's yes and the app's **Save**.
2. **Edit** · `/edit-orch quick-fix use a cheaper reviewer`. The proposal lists only the changed model as before → after, and saving publishes a new revision on the parent revision.
3. **Refused save** · Saying "no, change X" at the proposal saves nothing and returns to the interview.
4. **Bad command** · `/edit-orch nope_here` puts "No orchestration with that id. Pick one from the list." in the thread and sends nothing.
5. **No run** · With Orchestra on and a default set, sending a designer command starts no run of that orchestration.

## Out of scope

- Editing the starter in place. The designer suggests a duplicate instead.
- A form editor. Chat is the interface, as the owner chose.
- Any orchestration the compiler refuses.

## Risks

| Risk                                   | Mitigation                                                                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| An agent saves without the owner's yes | Saving needs a person's app answer bound to the proposal's attempt, hash, id and parent; the workflow repeats every check itself |
| A designer writes the library directly | `designer.md` allows only the draft file and the read-only CLI commands; the library needs the app click                         |
| A prompt carries a credential          | The shared credential scan refuses it in `check` and again in `orchestra-save`                                                   |
| The model list is stale or huge        | The call lists only ready instances, at most 40, and `orchestra-lib models` stays the fallback                                   |
