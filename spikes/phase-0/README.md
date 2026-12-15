# Phase 0 probe files

These files exist only for the spike in `docs/PHASE_0_SPIKE.md`. They are not part of the extension, the installer or the npm package, and they are deleted once S1 to S4 are recorded.

- `probe.json` is the S1 file. Copy it into the folder T3 Code serves as the custom frontend, under `orchestra/`, and rewrite it with `{"n":2}` for the second half of the check.
- `s3-probe.ts` is the scratch T3 Code workflow for S3. Copy it to `%USERPROFILE%\.t3\workflows\orchestra-s3-probe.ts`. It takes a project, a list of modes and a list of models, gives each provider and mode its own probe file named `orchestra-s3-probe-<instanceId>-<mode>.txt`, and records whether the write happened.
- `s4-notices.tsx` is the divider S4 renders in the two candidate anchors. Copy it into `apps/web/src/components/chat/` in the T3 Code checkout, where its `./TimelineSystemDivider` import resolves.
