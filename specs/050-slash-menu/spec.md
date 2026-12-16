# Spec · The designer commands in the slash menu (3.0, part 7)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The seventh part of Orchestra 3.0, after [the redesigned menu](../049-menu-redesign/spec.md).

## Why

`/add-orch` and `/edit-orch` start the Orchestra designer, but only for someone who already knows the words: the list that opens when `/` is typed in the composer showed T3 Code's own commands and the provider's, and neither of ours. The owner: "when i type / it should show" and "as now when i type / it not show".

The owner named two ways: install the commands as skills in the agents' own files, or add them to T3's list. This part adds them to the list in the Orchestra interface. One change then covers every provider, and nothing is written into the configuration of Claude, Codex or OpenCode.

## User stories

- **US1** · As the owner, when I type `/` at the start of a message I see `/add-orch` and `/edit-orch` with a line that says what each does, and I can pick one.

## Acceptance

1. With the Orchestra interface, the list that opens on `/` at the start of a message holds `/add-orch` and `/edit-orch`, before the provider's own commands, whichever provider is selected and also when no provider reports any command.
2. Each has a description that starts with "Orchestra:".
3. Typing after the `/` filters them like every other command. Picking one puts the command and a space in the composer, ready for the description, or for the id and the change.
4. Sending the message works as before: the command becomes a designer call.
5. A provider that already has a command with the same name keeps its own entry, and ours is not added a second time.
6. The list given to T3 Code keeps its identity while the provider's list does not change, so the menu is not rebuilt on every keystroke.
7. One patch is added to the composer, P11, which replaces one line. The import patch P1 names the new function.

## Limits

- The commands are listed where T3 Code lists provider commands, so they appear only when `/` starts the message, which is also the only place they work.
- Without the Orchestra interface the commands are not listed. They are part of the interface build, like the button.
- T3 Code leaves a command out of the list when the provider has a skill of the same name. A skill named `add-orch` or `edit-orch` would therefore hide ours. Orchestra installs no such skill.

## Out of scope

- Installing skills or commands into a provider's own files.
- The Orchestra window and the release.
