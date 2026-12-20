# Design · Fast first install

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

T3 Code's desktop ships its web client inside `resources\server.asar` at `apps/server/dist/client`. An Orchestra build of the same T3 release shares most files with it byte for byte: on 0.1.17, 800 of about 1,130 files, and the rest compress to about 6 MB with Brotli.

`scripts/make-overlay.ts` runs `build.mjs --portable`, which keeps `__ORCHESTRA_ENTRY__` in the bundle. It then compares each built file with the local T3 client and writes `extension/interface/overlays/<T3>.json` plus `orchestra-button-<T3>.br`, the Brotli-compressed concatenation of the differing files in list order. The JSON carries the release URL of the `.br` file, its SHA-256 and size, the button fingerprint and the marker fields. `payload-sources.ts` ships every overlay JSON, so its hashes are covered by the package manifest.

`scripts/setup-fast.ts` reads the asar header and the needed files through one file handle. `assemble` validates every path first, copies and checks the T3 files, then downloads with a two-minute timeout, checks the size and hash, and decompresses with a limit equal to the listed total. It writes into `build\button-<T3>` and swaps the folder into `interface\<T3>` only after everything checks. `addButton` tries it only when no button can be reused. The `build-interface` command still builds locally.

The release becomes public only after the `.br` file is uploaded to the draft, so npm never publishes a payload whose download is missing. A stale overlay falls back to the local build.
