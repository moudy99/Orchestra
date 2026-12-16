# Design · The designer commands in the slash menu (3.0, part 7)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

T3 Code builds the `/` list in `useComposerMenuItems` from three sources: its own commands, the selected provider's `slashCommands`, and skills. Picking a provider command writes `/<name> ` into the composer, which is exactly what the designer commands need, and `orchestraBeforeSend` already turns the sent text into a designer call.

- `extension/interface/orchestra/designer.ts` · `designerCommands` holds the two names and descriptions. `withOrchestraCommands(commands)` returns the provider's list with ours in front, leaves out a name the provider already has, and remembers the result per input list in a `WeakMap` so the same input gives the same array.
- `extension/interface/patches.mjs` · P11 replaces `selectedProviderSlashCommands,` in the call to `useComposerMenuItems` with `selectedProviderSlashCommands: withOrchestraCommands(selectedProviderSlashCommands),`. It is the first patch that replaces a line; `insertOnce` already supports it. P1 imports the function.
- `tests/fixtures/t3code-0.1.16/ChatComposer.fixture.txt` gains the trimmed call with the anchor.

## Tests

- `tests/orchestra-designer-logic.test.ts`: both commands come first, a name the provider has is kept once and is the provider's, the same input gives the same array, an empty list gives the two commands, and each listed name is a command the designer parses.
- `tests/interface-patches.test.ts`: the fixture holds the anchor once, the patch applies once and a second run changes nothing, and undoing every patch gives the fixture back, now also for a patch that replaces.
- The interface is type-checked against the T3 Code 0.1.16 source with the patches applied.
