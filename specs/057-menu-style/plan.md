# Design · A simple Orchestra menu in the theme's colours

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/OrchestraSwitch.tsx` · `OptionLabel` draws an orchestration's name and its number of agents in the picker's button and list, and T3 Code's `SelectItem` marks the chosen one. The header is a plain `PopoverTitle` with the state and the switch, and the composer button keeps `ComposerControl`'s own `aria-pressed` look. The list of the picker is at most `min(16rem, available height)` high, the route sits in a box of fixed height and the team list has a fixed `h-60` in place of `max-h-60`, each scrolling.
- `OrchestraWindow.tsx`, `OrchestraTabs.tsx` and `OrchestraHowTo.tsx` · the green and teal of 3.1.0 become `primary` at low opacity for fills and borders and `text-primary` for marks. The window loses its glow and the badge its gradient and its spin-in.
- `OrchestraSwitch.tsx` and `extension/interface/patches.mjs` · the row for this thread and its model is gone, so patch P2 no longer passes `conductor` and `SwitchContext` loses it. A line of text under the team list takes its place.
- Every Orchestra component · fixed `emerald`, `amber` and `sky` become T3 Code's `success`, `warning` and `info`, their text `*-foreground`, which carry their own dark values. The Definitions card's stripe and badge use `primary`. `animate-pulse` becomes `motion-safe:animate-status-pulse`, T3 Code's stepped pulse, which keeps to its rule against continuously repainting animations.
- No change to state, the library, the run engine or the installer.
