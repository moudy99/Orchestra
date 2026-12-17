# Design · An Orchestra logo

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/OrchestraLogo.tsx` · the logo as one inline SVG on a 48 grid. The beam's gradient gets an id from `useId`, so several logos on one page do not share it. The players and the spark keep fixed colours; the staff uses `currentColor` at low opacity.
- `OrchestraSwitch.tsx`, `OrchestraWindow.tsx` and `OrchestraHowTo.tsx` · the people icon becomes `OrchestraLogo`. In the composer button the logo takes `ComposerControl`'s own icon size.
- `state.ts` · `useSharedRunIndex` keeps one copy of `runs.json` for every subscriber with `useSyncExternalStore`, reloaded every 15 seconds and on focus, and stops when nothing listens.
- `OrchestraThreadMark.tsx` · shows the logo with the tooltip "Uses Orchestra" when the thread's switch is on, its stored entry has a ticket, or a published run names the thread.
- `extension/interface/patches.mjs` · P12a imports the mark in `SidebarThreadRow.tsx`, and P12 and P12b put it before the draft indicator in the row's two layouts. `insertOnce` now skips a patch when its applied text is present, not when its insert is present anywhere, so one insert can go in at two anchors.
- No change to the run engine, the library or the installer.
