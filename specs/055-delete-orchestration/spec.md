# Spec · Delete an orchestration from the Orchestra window

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The first change after [release 3.0.0](../052-release-three/spec.md). It is planned for 3.1.0.

## Why

An orchestration could be removed only with `orchestra-lib archive <id>` in a terminal. The owner, on 2026-12-16: "add button to delete orch from the page or orch workflows ( with confirm dialoag first )". The Orchestra window only read the library, so the button needed a way to change it. The owner chose that the window asks T3 Code to run the fixed archive command in a terminal, and that the button follows 3.0.0 in the next release.

## User stories

- **US1** · As the owner, I delete an orchestration I made from its page in the Orchestra window, after confirming in a dialog.

## Acceptance

1. The detail view of an orchestration in Definitions has a Delete button. The Full Team starter has none.
2. Delete opens a dialog that names the orchestration, says that it leaves the menu and the page, that a started run keeps going and how to bring it back. Nothing changes before Delete is chosen there, and Cancel closes it.
3. On Delete the window opens a T3 Code terminal that no view shows, writes `node "<version folder>/bin/orchestra-lib.cjs" archive <id>` into it, waits up to 15 seconds until the published library lists the orchestration as archived, closes the terminal and reads the library again, so the menu and the page drop it at once. The terminal is opened on this machine's own T3 Code, whichever environment the thread uses, and with T3 Code's default shell, not the one chosen for interactive terminals.
4. The command is built only from an id that matches the library's id rule and from an install folder made of letters, digits, spaces and `_ . : ( ) ' \ / -`. Otherwise nothing is run and the window says so.
5. When the terminal cannot be opened, or the library did not change in time, the window says so and names the command to run by hand.
6. A deleted orchestration that was the default gives the default back to the Full Team. A thread that had it chosen shows "The chosen orchestration is no longer in the library" until another one is chosen, as it now does for any archived orchestration.

## Limits

- Delete archives. The library keeps the orchestration and its revisions, and `orchestra-lib restore <id>` brings it back. Nothing in the window restores it.
- The window cannot read the command's output, so every failure reads the same: the library did not change. The library refuses the starter and an id it does not know.
- It needs the terminal permission of T3 Code's session, which the local desktop app has.
- The terminal runs whatever `node` its shell finds, as `orchestra-lib.cmd` does.
- A run that already started is not stopped.
- The shell loads the user's profile, so a slow profile counts against the 15 seconds, and the command enters the shell's history.
- Closing the terminal stops the command. If that happens after the library changed and before it was published, the page still lists the orchestration and a second Delete fails: `orchestra-lib publish` corrects the page.
- Reloading or closing T3 Code during the wait leaves the hidden shell open until T3 Code exits.
- An install folder with other characters, such as `&` or `%`, cannot use the button.

## Out of scope

- Erasing an orchestration from the library, restoring from the window, and deleting several at once.
