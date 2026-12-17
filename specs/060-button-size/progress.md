# Evidence · A colour ring on the Orchestra button when on

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Task | Evidence |
| --- | --- | --- |
| 2026-12-17 | T001 | The owner rejected the tint and ring and then a larger button, and chose D from four options drawn as a mock-up of the composer toolbar. |
| 2026-12-17 | T001 | The ring's mask and gradient were rendered in Chromium with T3's HTML preview: a 1-pixel ring in the logo's colours with the label untouched. Simulated, not the T3 window. |
| 2026-12-17 | T003 | Two review subagents. Fixed from their findings: the size change's transition slowed hover; the ring animated `background-position`, which repaints every frame, so it now slides a wider span with `transform`; T3's pressed fill showed under the ring. |
| 2026-12-17 | T003 | `3.2.2-dev.3`: `npm run check` 793 pass, 0 fail, packaged, installed and built with exit 0, and T3's type check has no error in Orchestra's files. Not observed: the ring in the T3 window. |
| 2026-12-17 | T003 | PR #124 passed its checks and was merged with rebase. Release `v3.2.2` published `@moudy99/orchestra@3.2.2` to npm. |
