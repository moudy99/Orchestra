# Design · Keep the button across upgrades

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The button baked `versions\<v>\conduct.md` into its bundle, so each upgrade needed a 15-minute rebuild from T3 source even when the button code was unchanged. The installer now writes `%LOCALAPPDATA%\Orchestra\active\` from the installed version: the CLIs already find their data through `LOCALAPPDATA`, so a copy works anywhere. The build passes `--entry <root>\active\conduct.md`, and `build.mjs` writes `fingerprint`, a SHA-256 over `build.mjs`, `fingerprint.mjs`, `patches.mjs`, `source.mjs` and `orchestra/` with line endings normalized. `serves` in `setup-host.ts` compares that value with `buttonFingerprint(versions\<v>\interface)`. `ourEntry` in `logic.ts` accepts `<root>\active\<file>` and `<root>\versions\<v>\<file>` for either kind of entry.

`active` changes only after `addButton` confirms reuse or `runBuild` succeeds. A workflow-only install or a failed build leaves it, so a button never runs a conductor newer than its own code. The copy writes every `.new` draft before the first rename. A team already running from a thread picks up the new command bundles on its next call. Patch releases keep the run journal and command replies compatible, as spec 069 checked for the memo.

`setup-ui.ts` maps the build's `> git`, `> npx … install` and `> npx … build` lines to the three steps of a timed spinner and keeps the last eight lines for a failure. `frontendInUse` reads T3's `desktop-settings.json` without writing it, and uninstall refuses while it points inside `<root>\interface`.

The first install still builds once. A prebuilt overlay for a fast first install is the next spec.
