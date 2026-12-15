# Design · Release Orchestra 2.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Order of work

1. **Write the notes first, against the packed tarball.** `README.md` and `extension/npm/README.md` describe what a person actually gets: turning Orchestra on in the composer, the notices, the Orchestra window, `/add-orch` and `/edit-orch`, upgrading from 1.1.0, and how to open the custom frontend.
2. **Then the version.** `scripts/payload-sources.ts` move to `2.0.0` in one commit, after the other phases are merged and live-checked, so the tree that carries the bump is the tree that was checked.
3. **Then the install over 1.1.0** on the owner's machine, with the upgrade rules in this spec checked one by one and recorded.
4. **Then the release**, with the owner's authorization: the GitHub release `v2.0.0` from `main` starts `publish.yml`, which checks the tag against the package version, runs `npm run check` and `npm run package`, and publishes with trusted publishing.
5. **Then the proof**: the publish run, `npm view`, and `npx @moudy99/orchestra@latest doctor` in a clean folder, all recorded in `progress.md` with the run URL and the shasum.

## Change of plan

The version bump and the README rewrite were held back until the other phases merged. Both are on this branch now. The owner's machine had already moved from 1.1.0 through the 2.0 dev builds, so the install that is checked is 2.0.0 from npm over `2.0.0-dev.7`, followed by live runs in the throwaway repository.

## Rollback

Written down before it is needed, in the spec's risks table and in `docs/HANDOFF.md` when the notes are written: deprecate 2.0.0 with a reason, put `latest` back on 1.1.0, and set the GitHub release back to draft. Nothing else is deleted.
