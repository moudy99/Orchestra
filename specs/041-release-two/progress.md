# Evidence · Release Orchestra 2.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date       | Item | Result                                                                                                                                                                                      |
| ---------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | T001 | Spec, design and this evidence format written from phase 8 of the 2.0 plan and the definition of done in section 6. Preparation only: no version bump and no README rewrite on this branch. |

| 2026-12-15 | State after 038 | 038 merged at `98bf7b6` as `2.0.0-dev.6`, with the composer switch, the Orchestra window (Runs, Definitions, How to add), per-agent names and models, and the strict interface type check. 039 was closed rather than merged: the same work lives in that window now. This release spec is unchanged by that; the notes it will describe are the window's, not a Settings page's. |
| 2026-12-15 | T002–T005, T011 | Both READMEs describe 2.0: the Orchestra switch, the Orchestra window (Runs, Definitions with names and models, How to add), `/add-orch` and `/edit-orch` with the Save click, and the upgrade from 1.1.0. 035 to 041 are in the register. The rollback is in `docs/HANDOFF.md`. |
| 2026-12-15 | Phases merged | 038 (PR 72) and 040 (PR 75) merged by rebase. 039 (PR 73) closed: the Orchestra window replaces it. |
| 2026-12-15 | Dev install | `2.0.0-dev.7` installed over `2.0.0-dev.6` on the owner's machine: all three workflows registered (`orchestra`, `orchestra-save`, `orchestra-full-team`), the library kept at Full Team revision 2, the interface built. A hand-filed proposal started `orchestra-save`, and a `t3` command-line "save" was refused with the library unchanged. |
| 2026-12-15 | T006, T007 | Version `2.0.0` in `scripts/payload-sources.ts`. `npm ci --ignore-scripts` and `npm run check`: 731 tests, 728 passing, 3 skipped. `npm run package` wrote `@moudy99/orchestra@2.0.0`: 5 files (LICENSE, README.md, cli.cjs, package.json, payload.json), 378.1 kB packed, 2.2 MB unpacked, local shasum `de2e89c4173f8180676db8cf2b2702e4195d85b0`. The published shasum comes from the release run. |

## Open

- T008 and T009: the machine was upgraded from 1.1.0 through the 2.0 dev builds, so the npm install of 2.0.0 over `2.0.0-dev.7` is the upgrade that is checked. The definition-of-done runs follow the release, on the owner's instruction, in `C:\Repos\orchestra-trial`.
- T010: the owner authorized publishing 2.0.0 on 2026-12-15. The run URL and shasum are recorded here after it finishes.
