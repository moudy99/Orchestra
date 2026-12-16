# Design · Designer commands without arguments, and the next run in a thread (3.0, part 8)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The designer commands

- `extension/interface/orchestra/designer.ts` · `parseDesignerCommand` returns the action and the text after the command and never refuses. `designerSend` takes the first word of an edit as the target only when the library has an orchestration with that id; otherwise the target is empty and the whole text is the request. It returns the call text or `null`, so the cancel path and its toast are gone. `buildDesignerCall` takes the target, and titles a call without one "Edit an orchestration". `parseDesignerCall` accepts an edit without a target.
- `extension/designer.md` · an edit without `orchestration <id>@<revision>` is no longer damaged. Section 2 tells the designer to run `list`, offer the orchestrations that can be edited with the question tool and use the chosen one's current revision as the parent. Section 3 makes the interview a guided sequence of steps.

## The next run

- `extension/interface/orchestra/logic.ts` · `shouldStart` asks whether Orchestra is on, whether a run is live and whether the prompt is plain. The first-message rule is removed.
- `extension/interface/orchestra/useOrchestraSend.ts` · `live` is true when the thread's phase is `running` or `connecting`, or when the newest published run of the thread is running or waiting. The phase covers the seconds between sending a call and the run's first publication.
- `extension/interface/patches.mjs` · P3 passes `phase`, which `ChatComposer` already holds.
- `extension/interface/orchestra/OrchestraSwitch.tsx` · `locked` follows the live run instead of the stored start time.
- `extension/conduct.md` · one paragraph on several runs in one thread. The engine and the `orchestra-run` command need no change: a journal belongs to a ticket, and nothing ties a thread to one run.

## Tests

- `tests/orchestra-designer-logic.test.ts`: the command parser, an edit with a known id, an edit with no text, with an unknown id and with free text, and the call round trip without a target.
- `tests/orchestra-ui-logic.test.ts` and `tests/orchestra-before-send.test.ts`: the start rule, a message during a live run, and a message after a finished run, which gets a new ticket in the same thread.
- The interface is type-checked against the T3 Code 0.1.16 source with the patches applied.
