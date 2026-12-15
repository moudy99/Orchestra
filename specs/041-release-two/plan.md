# Design · Release Orchestra 2.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Order of work

1. **Write the notes first, against the packed tarball.** `README.md` and `extension/npm/README.md` describe what a person actually gets: turning Orchestra on in the composer, the dialog, the panel and the notices, Settings → Orchestra, `/add-orch` and `/edit-orch`, upgrading from 1.1.0, and how to open the custom frontend.
2. **Then the version.** `package.json` and `scripts/package-extension.ts` move to `2.0.0` in one commit, after the other phases are merged and live-checked, so the tree that carries the bump is the tree that was checked.
3. **Then the install over 1.1.0** on the owner's machine, with the upgrade rules in this spec checked one by one and recorded.
4. **Then the release**, with the owner's authorization: the GitHub release `v2.0.0` from `main` starts `publish.yml`, which checks the tag against the package version, runs `npm run check` and `npm run package`, and publishes with trusted publishing.
5. **Then the proof**: the publish run, `npm view`, and `npx @moudy99/orchestra@latest doctor` in a clean folder, all recorded in `progress.md` with the run URL and the shasum.

## What is deliberately not in this branch yet

The version bump and the README rewrite. Both describe a release that has not been authorized, and writing them early would put "2.0.0" in a tree that cannot yet be installed as 2.0.0. This branch carries the spec, the design, the tasks and the evidence format; the bump lands as the last commit before the release.

## Rollback

Written down before it is needed, in the spec's risks table and in `docs/HANDOFF.md` when the notes are written: deprecate 2.0.0 with a reason, put `latest` back on 1.1.0, and set the GitHub release back to draft. Nothing else is deleted.
