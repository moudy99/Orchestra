# Design · The analyst's questions are asked directly (3.0, part 3)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Where the approval was

The engine's human step (`src/adapters/t3/kinds/human.ts`) asked one question after every requirements draft. With nothing open it offered `approve`, `revise` and `stop`. With open questions it offered `revise` and `stop`, and the conductor showed that as a card before asking for the reason. The orchestration's `policy.approval` and the thread's mode decided whether an approval could be given for the user, in the engine and again in the conductor (`threadApproval` in `src/adapters/conductor/journal.ts`).

## What changes

- The human step returns the `approve` outcome by itself when the draft has no open questions. It records `approvedBy: "no-open-questions"` with the draft's mark, so later steps still get the note that the text is the agreed scope.
- With open questions it asks as before, with `revise` and `stop`. `revise` needs the user's text, which becomes the analyst's feedback.
- The rules for who may approve are deleted from the engine, and the conductor's own approval is deleted with them. `settle` is now the plain replay.
- `question()` in `src/adapters/conductor/instruct.ts` copies the open questions into the instruction as `questions`.
- `extension/conduct.md` tells the main thread to ask those questions with its question tool and to send the answers as the reason of `revise`.
- The note later agents read (`approved()` in `kinds/common.ts`) says the text is the agreed scope of the run.

The route does not change. Every compiled orchestration keeps its human step and its `approve`, `revise` and `stop` edges, so stored revisions and their digests stay valid.

## Why in the engine

Since 3.0 the engine runs only under the conductor, so there is one place to decide. Doing it in the conductor alone would need the engine to accept an approval nobody gave, recorded as the user's.

## What the user loses

There is no step at which the user reads the requirements before work starts, and no "send feedback" choice when nothing is open. The user can still stop the thread in T3 Code. The analyst's reply stays in its own subagent thread.

## Tests

- `tests/run-orchestra.test.ts`: a scope with nothing open asks nothing, under both policy values. Open questions offer only `revise` and `stop`. The tests of who may approve are removed with the rules.
- `tests/run-orchestra-parity.test.ts`: the 1.x engine still asks for the approval, so the shared answers drop it for the new engine, and one test states the difference.
- `tests/conduct-thread.test.ts`: the `questions` field, the answer going back to the analyst, `stop`, and no `questions` on a paused step.
