# Phase 0 probe files

These files exist only for the spike in `docs/PHASE_0_SPIKE.md`. They are not part of the extension, the installer or the npm package, and they are deleted once S1 to S4 are recorded.

- `probe.json` is the S1 file. Copy it to `<custom frontend>/orchestra/probe.json` and rewrite it with `{"n":2}` for the second half of the check.
- `s3-probe.ts` is the scratch T3 Code workflow for S3. Copy it to `~/.t3/workflows/orchestra-s3-probe.ts` on Windows (`%USERPROFILE%\.t3\workflows\orchestra-s3-probe.ts`).
- `s4-notices.tsx` is the component S4 renders in the two candidate anchors. It is written against the T3 Code 0.1.16 source tree, not this repository, so its import is relative to `apps/web/src/components/chat/`.
