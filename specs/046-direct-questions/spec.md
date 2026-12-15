# Spec · The analyst's questions are asked directly, and nothing is asked when none are open (3.0, part 3)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The third part of Orchestra 3.0, after [the composer conducts](../045-composer-conducts/spec.md).

## Why

The owner ran the installed `3.0.0-dev.1` from the Orchestra button and reported two faults in how the run asks them.

- When the analyst had open questions, the thread first showed a card titled "Orchestra requirements … need your decisions before approval" with the choices `revise` and `stop`. Only after `revise` did it ask the real question. The owner: "it should show question direct".
- When nothing was open, the thread still showed "Approve Orchestra requirements …?". The owner: "no need to ask user every time to approve".

## User stories

- **US1** · As the owner, when the analyst has open questions I am asked those questions themselves, at once, and my answers go back to the analyst.
- **US2** · As the owner, when the analyst has no open questions the run goes on to the next agent without asking me anything.

## Acceptance

1. A requirements draft with no open questions is taken as the agreed scope. The run asks nothing and goes on to the next step.
2. A draft with open questions makes one `ask` instruction that carries the questions as a list, `questions`, beside its body and choices. Its choices are `revise` and `stop` only.
3. The conductor's instructions tell the main thread to ask each of those questions with its normal question tool, without first offering `revise`, to send the answers with `answer … revise --reason-file`, and to send `stop` when the user says so.
4. An answer with `revise` and the user's text starts the analyst again with that text. `stop` ends the run. `approve` is refused as a bad choice.
5. An `ask` that is not about open questions, such as a paused step, carries no `questions` and is asked as before.
6. Later agents are told the requirements text is the agreed scope of the run. They are no longer told the user approved it.
7. The Orchestra menu, the Definitions page and the designer's instructions no longer say the user approves the scope.

## Out of scope

- The `policy.approval` field of an orchestration. It stays in the stored format, with both values, so saved orchestrations stay readable. It no longer changes a run. Removing it, or bringing back an "always ask" choice, is a later decision of the owner.
- The 1.x `orchestra-full-team` workflow, which still asks for an approval.
- The run history, the agent that is running now and the rest of the Orchestra window. That is part 4.
- The README, the package's README under `extension/npm` and `AGENTS.md`, which still describe the approval. They change with the release.
- A run started on `3.0.0-dev.1` that is still waiting at its scope question. After the update an `approve` already recorded still goes on, but a recorded `stop` or `revise` with nothing open is not applied. Finish or stop such a run before installing.
