# Spec · Release Orchestra 2.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Phase 8 of [the 2.0 plan](../../docs/ORCHESTRA_2_PLAN.md). Documentation and version only.

## Why

2.0 changes how Orchestra is installed and used: one `orchestra` engine runs any orchestration, the installer ships the library CLI and seeds it, and the interface gains a composer switch, a run panel, notices, a Settings page and two designer commands. A release is the point where a person installing for the first time gets all of that, and where the notes have to say what changed for someone upgrading from 1.1.0.

## User stories

- **US1** · As the owner, I can publish 2.0.0 from `main` and the npm package matches the tag.
- **US2** · As someone upgrading from 1.1.0, my request files, my library and any run in flight keep working.
- **US3** · As someone installing fresh, `npx @moudy99/orchestra@latest doctor` passes and the notes tell me how to turn Orchestra on and open the custom frontend.
- **US4** · As the owner, nothing is published until I say so, and the rollback is written down before I need it.

## Acceptance

1. `npm ci --ignore-scripts`, `npm run check` and `npm run package` pass, and `progress.md` records the test count and the pack listing.
2. Installing the packed tarball over 1.1.0 shows 2.0.0 in `orchestra status`, all three workflows registered (`orchestra`, `orchestra-save`, `orchestra-full-team`), the library seeded once and the interface built.
3. Every item of the 2.0 definition of done in section 6 of the plan is checked on that install and recorded.
4. `npm view @moudy99/orchestra version` returns `2.0.0` with provenance shown, and `npx @moudy99/orchestra@latest doctor` passes in a clean folder.
5. The release is marked Latest, with the run URL and the npm shasum recorded.

## Out of scope

- Anything in 2.1: removing `orchestra-full-team`, a webhook start, the diagram view.
- A version bump before the other phases are merged and live-checked. This spec is written and reviewed first; the bump is the last commit.

## Risks

| Risk                                                     | Mitigation                                                                                                                                                           |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publishing is irreversible                               | The release is the last step, after the owner's explicit go, and the rollback (deprecate, dist-tag back to 1.1.0, release back to draft) is written before it starts |
| The tag and the package version drift                    | `publish.yml` refuses a tag that does not equal the package version                                                                                                  |
| An upgrade breaks runs in flight                         | 2.0 still registers `orchestra-full-team`, and the upgrade rules are checked on the owner's machine, not assumed                                                     |
| The notes describe a build that is not the one published | The notes are written against the packed tarball that was installed and checked, not against `main`                                                                  |
