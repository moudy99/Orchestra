# Design · Designer commands without arguments, and the next run in a thread (3.0, part 8)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The designer commands

- `extension/interface/orchestra/designer.ts` · `parseDesignerCommand` returns the action and the text after the command and never refuses. `designerSend` takes the first word of an edit as the target only when the library has an orchestration with that id; otherwise the target is empty and the whole text is the request. It returns the call text or `null`, so the cancel path and its toast are gone. `buildDesignerCall` takes the target, and titles a call without one "Edit an orchestration". `parseDesignerCall` accepts an edit without a target.
- `extension/designer.md` · an edit without `orchestration <id>@<revision>` is no longer damaged. Section 2 tells the designer to run `list`, offer the orchestrations that can be edited with the question tool and use the chosen one's current revision as the parent. Section 3 makes the interview a guided sequence of steps.

## The next run

- `extension/interface/orchestra/logic.ts` · `shouldStart` asks whether Orchestra is on, whether a run is live and whether the prompt is plain. The first-message rule is removed.
- `extension/interface/orchestra/runs.ts` · `threadLive(run, phase)` is the one rule for the send and the menu: true when the thread's phase is `running` or `connecting`, or when the newest published run of the thread is running or waiting. The phase covers the seconds between sending a call and the run's first publication.
- `extension/interface/patches.mjs` · P3 and P2 pass `phase`, which `ChatComposer` already holds.
- `extension/interface/orchestra/OrchestraSwitch.tsx` · `locked` follows `threadLive` instead of the stored start time. The phase counts only while Orchestra is on, so an ordinary turn in a thread without Orchestra locks nothing.
- `extension/interface/orchestra/useOrchestraSend.ts` · a designer command turns the thread's switch off with a notice, because a reply to the designer is a plain message in a thread with no live run and would otherwise start a run. The send reads the library every 5 seconds, since `ChatView` stays mounted between threads and a save in the Orchestra window raises no focus event.
- `extension/interface/orchestra/logic.ts` · the stored thread entry keeps only the thread's own model picks, so the next run reads the orchestration's models again.
- `extension/interface/orchestra/state.ts` · the library and the published run files are set in state only when their text changed, so the polls do not render the composer again.
- `extension/conduct.md` · one paragraph on several runs in one thread. The engine and the `orchestra-run` command need no change: a journal belongs to a ticket, and nothing ties a thread to one run.

## Tests

- `tests/orchestra-designer-logic.test.ts`: the command parser, an edit with a known id, an edit with no text, with an unknown id and with free text, and the call round trip without a target.
- `tests/orchestra-ui-logic.test.ts` and `tests/orchestra-before-send.test.ts`: the start rule, `threadLive` for each run state and phase, a message during a live run, a message after a finished run, which gets a new ticket in the same thread, the designer command's signal, and the orchestration's models read again for the next run.
- The interface is type-checked against the T3 Code 0.1.16 source with the patches applied.
