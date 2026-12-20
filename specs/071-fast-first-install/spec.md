# Spec · Fast first install

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a new Orchestra user, I want the first install to set up the button in about a minute with a small download, instead of building T3 Code from source for 15 minutes.

- FR-001 Each release can carry, per T3 Code version, an overlay: a list of every file of the built button with its SHA-256 and size, and a compressed download with only the files that differ from T3 Code's bundled client. The list ships in the verified payload. The download is a release asset.
- FR-002 When no reusable button exists, setup uses the overlay if it is for the installed T3 Code version, its fingerprint matches the installed button sources and T3 Code's archive is present. It copies the matching files from T3 Code's `server.asar` without changing it, downloads the rest and checks the download and every file against the list before it replaces the button folder.
- FR-003 The built button carries a placeholder entry. Setup fills in this user's `active\conduct.md`, escaped for a JavaScript string without replacement patterns, and writes the marker with that entry and the fingerprint, so later upgrades reuse it.
- FR-004 Any mismatch, a missing file, an unsafe path, a failed download or a folder Orchestra did not make stops the quick path, leaves the earlier button, says why and falls back to the local build.
- FR-005 The maintainer script refuses an overlay whose build does not match the button sources, that names the build PC's home folder or that uses the entry outside a plain double-quoted or template string in a JavaScript file. Publishing stops unless every overlay matches the button sources, points at this release and its download matches.

## Acceptance

1. A first install on T3 Code 0.1.17 sets up the button with about 6 MB of download and no build.
2. A changed T3 Code file or download stops the quick path and the local build runs.
3. The button from the quick path starts runs through the user's `active` entry.
