# Spec · Keep the button across upgrades

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user, I want an Orchestra upgrade to keep my button without a long rebuild, to see a short progress line when a build is needed, to know that the View menu needs Alt, and to uninstall without breaking T3 Code.

- FR-001 When the installer reuses a button or finishes a build, it copies the conductor, the designer, both command files, their bundles and the built-in teams into a stable `active` folder. It reads every source before it replaces any file. New buttons use `active\conduct.md` as their entry. A failed build or a workflow-only install leaves the earlier `active` folder, so an earlier button keeps its matching conductor.
- FR-002 A button records a fingerprint of its own source files. An upgrade reuses the button T3 Code selects, or the one built for the installed T3 Code, when that fingerprint matches the new version's button sources. Buttons that point to a versioned entry keep the earlier rule.
- FR-003 A button on the `active` entry still recognizes calls sent from earlier versioned entries under the same Orchestra folder.
- FR-004 A button build shows one progress line with the step, its number of three and the elapsed time instead of the build output. A failure names the log and shows its last lines.
- FR-005 Every instruction that names the View menu says to press Alt first.
- FR-006 Uninstall stops before asking or removing anything while T3 Code's custom frontend is inside Orchestra's interface folder, and tells the user to restore the bundled frontend first. Uninstall removes the `active` folder.

## Acceptance

1. Upgrading from a 3.5.3 button to a release with the same button sources reuses it with no build.
2. Changing any button source file makes the installer rebuild.
3. A build shows only `Step N of 3 · …` lines.
4. Uninstall with the Orchestra frontend selected stops and removes nothing.
