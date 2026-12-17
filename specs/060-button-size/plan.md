# Design · A colour ring on the Orchestra button when on

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/SingingLogo.tsx` · `OrchestraRing` is an absolutely placed span over the button's border, masked to a 1-pixel ring, holding a span twice as wide with the logo's colours repeated twice. A Web Animation slides that span by half its width in a 6-second loop with `transform`, so the compositor moves it without repainting. It is skipped with reduced motion and cancelled when the ring unmounts.
- `extension/interface/orchestra/OrchestraSwitch.tsx` · `SwitchTrigger` renders the ring and a semibold label when Orchestra is on, and replaces T3's pressed fill with a transparent one. The tint, ring shadow and size change of earlier drafts are removed.
- `scripts/payload-sources.ts` · version 3.2.2.
