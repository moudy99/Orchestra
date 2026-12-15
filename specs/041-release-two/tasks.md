# Tasks · Release Orchestra 2.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 Read phase 8 of the 2.0 plan and the definition of done in section 6, and write this spec, its design and its evidence format.
- [ ] T002 Write `README.md`: install, turning Orchestra on in the composer, the dialog, the panel and the notices, Settings → Orchestra, `/add-orch` and `/edit-orch`, upgrading from 1.1.0, and opening the custom frontend.
- [ ] T003 Write `extension/npm/README.md` as the same content in a short list (no tables: prettier checks this file).
- [ ] T004 Update `docs/HANDOFF.md`: what 2.0 contains, and what is left for 2.1 (removing `orchestra-full-team`, a webhook start, the diagram view).
- [ ] T005 Register 035 to 041 in `specs/README.md` with their status and evidence links.
- [ ] T006 The version bump to `2.0.0` in `package.json` and `scripts/package-extension.ts`, as the last commit before the release, once every other phase is merged and live-checked.
- [ ] T007 `npm ci --ignore-scripts`, `npm run check` and `npm run package`; record the test count and the pack listing.
- [ ] T008 Install the packed tarball over 1.1.0 on the owner's machine and check the four upgrade rules and the three registered workflows.
- [ ] T009 Run the definition-of-done checks on that install and record each result.
- [ ] T010 With the owner's explicit authorization: create the release `v2.0.0`, watch the publish run, verify `npm view` and provenance, and run `npx @moudy99/orchestra@latest doctor` in a clean folder. Record the run URL and the shasum, and mark the release Latest.
- [ ] T011 Record the rollback in `docs/HANDOFF.md` before the release starts.
