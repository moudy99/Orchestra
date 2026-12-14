# Implementation plan · Install Orchestra from npm with an interactive terminal

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Summary and dependencies

**Predecessor** — [033](../033-ship-live-extension/spec.md) for the installer core, the payload and the interface build. Only the command line and the packaging change.

## Technical context

Strict TypeScript on Node 24. `@clack/prompts` 1.9.0 (MIT) draws the terminal interface. It is a development dependency because esbuild bundles it into `cli.cjs`, so the published package installs nothing else.

## Build order and boundary decisions

1. `scripts/setup-ui.ts` — The banner, the checklist, spinners, choices and the streamed interface build. It decides once whether the session is interactive.
2. `scripts/setup.ts` — The commands, the environment checks and the calls into `installer/windows` and `scripts/setup-host.ts`, which are unchanged.
3. `scripts/package-extension.ts` — Writes the payload, bundles the command and writes the package manifest to `.run/npm`.
4. `extension/npm/README.md` — The package page on npm.
5. `.github/workflows/publish.yml` — Publishes a GitHub release to npm.

## Decisions

- **npm only.** The owner chose to stop building the executable. Node's single executable support, `postject` and the "Press Enter to close" prompt are removed. The 1.0.0 executable stays on the Releases page.
- **Version 1.1.0.** The installer refuses the same version with different files, so the npm build needs a new version. Installing it over 1.0.0 is the update.
- **Bundled dependency.** Shipping `cli.cjs` with clack inside keeps `npx` fast and the published dependency tree empty.
- **Trusted publishing.** npm configures a trusted publisher in the settings of a package that already exists, so the first version needs one publish by the owner or a one-time token. Later releases publish from GitHub with OIDC and provenance.
- **x64 only.** The manifest names one architecture and the installer requires it to match the machine, so the package declares `cpu` from the build machine.

## Risks

npm runs whatever `latest` points to, so a broken release reaches users at once. The publish workflow runs the full checks first and refuses a tag that does not match the package version.
