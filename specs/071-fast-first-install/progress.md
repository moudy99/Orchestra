# Evidence · Fast first install

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at 77461b4 (3.5.3). The owner asked for a first install of about a minute with a small download.

## T001 · Offline

`tests/fast-first-install.test.ts` builds a small asar and checks the reader, a complete assembly with an entry that needs escaping, and refusals for a changed download, a changed T3 file before any download, an unsafe path and a folder Orchestra did not make. The entry test path holds quotes, backticks, `${…}`, `$` and a non-ASCII letter, and both string forms in the bundle evaluate to it.

## T002 · The 0.1.17 overlay

The first `make-overlay` run stopped at its own check: the bundler emits the entry as a template literal. Setup now also escapes backticks and `$`, and the check accepts both string forms. The second run took 487 s on the owner's PC with a warm package cache: the shallow clone of T3 Code 0.1.17 alone is over 110 MB, then 2 minutes for packages and 1 minute for the build. The overlay lists 1,099 files: 800 come from T3 Code's `server.asar` and 299 (21.0 MB) are in a 5.8 MB Brotli download. Only the main bundle carries the entry.

Observed on the owner's PC: `assemble` with the real overlay, T3 Code 0.1.17's installed `server.asar` and the real `.br` file as the download wrote the button in 969 ms. All 1,099 files equal the portable build with the entry filled in, and the marker names the given `active` entry. `npm run check` passed with 861 tests, 858 passing and 3 skipped. `npm run package` wrote 3.6.0 with the overlay in the payload.

## Review

A local review subagent found no blocking defect. Fixed from its findings:

- The entry is filled in with a replacer function. A path with `$&` or `$'` corrupted the bundle, and the test path now has both; the test fails on the earlier code.
- The new button is swapped in by renaming the old one aside and back on failure, so a failed rename keeps the earlier button.
- `scripts/check-overlays.ts` runs in the publish workflow before `npm publish`. It requires each overlay to match the button sources, to point at this release, and to have a downloadable asset with the listed size and hash.
- Overlay selection moved into `setup-fast.ts` and is tested for version, fingerprint, damaged JSON and a missing archive, which now fall back instead of stopping setup.
- The maintainer script accepts the entry only in JavaScript files.

Kept: Node's `fetch` ignores proxy variables unless `NODE_USE_ENV_PROXY` is set, so a user behind a proxy gets the local build as before.
