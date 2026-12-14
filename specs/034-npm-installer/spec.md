# 034 · Install Orchestra from npm with an interactive terminal

**Feature branch** `034-npm-installer` · 2026-12-15 · Implemented

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user on Windows, I want to install Orchestra with one `npx` command that shows clearly what it checks and does, so that I get the Full Team without downloading an unsigned executable.

This spec replaces the packaging of [033](../033-ship-live-extension/spec.md). The installer core, the payload, the manifest checks and the supported T3 Code versions are unchanged. The owner chose on 2026-12-15 to publish only to npm, to keep the 1.0.0 executable on the Releases page and to publish from GitHub Actions.

## User scenarios and testing

### US1 · Install with one command (P1)

**Independent test** — Run `npx @moudy99/orchestra@latest` on a machine with T3 Code 0.1.16. Verify the environment checklist, the choice between the full experience and the workflow only, a spinner for the install step, the streamed interface build and the next steps.

### US2 · Check, inspect and remove (P1)

**Independent test** — Run `doctor`, `status` and `uninstall`. Verify that `doctor` changes nothing, that `uninstall` asks before removing in a terminal and that scripted use with `--yes` or without a terminal never waits for input.

### US3 · Publish from GitHub (P2)

**Independent test** — Publish a GitHub release whose tag matches the package version. Verify that the workflow runs the checks, builds the package and publishes it with npm trusted publishing.

## Functional requirements

- **FR-001** · The package `@moudy99/orchestra` has one command, `orchestra`, with `install` as the default and `status`, `doctor`, `uninstall`, `build-interface` and `help`. An unknown command shows the usage and exits with 2.
- **FR-002** · `install` and `doctor` check Windows and the architecture, Node.js 24.12 or newer, Git, T3 Code and its version against the manifest. A failed required check stops `install` before anything is written. Git is required only for the button.
- **FR-003** · In a terminal the installer shows an animated banner, a choice between the full experience and the workflow only, spinners and the interface build in a short scrolling log, with the full log in the Orchestra `build` folder. Without a terminal, in CI or with `--yes` it prints plain lines and never asks.
- **FR-004** · `uninstall` asks for confirmation in a terminal. All existing installer rules from 033 still apply: manifest digests, the lock, link checks, active-run checks and request files kept by default.
- **FR-005** · The payload is read from `payload.json` beside the command. The published package contains only the bundled command, the payload, the README and the license, and has no runtime dependencies.
- **FR-006** · A refused install names its reasons. A same-version build with different files tells the user to uninstall first.
- **FR-007** · The publish workflow runs only for a published GitHub release, checks that the tag equals `v` plus the package version and publishes with OIDC trusted publishing, without a stored npm token.
- **FR-008** · The package description states that Orchestra is unofficial and not affiliated with T3 Code.

## Out of scope

Code signing, other operating systems, other T3 Code versions, a separate `update` command (installing a newer version over an older one is the update) and removing the 1.0.0 executable from the Releases page.

## Success criteria

- **SC-001** · Offline tests cover the command parsing, a failing `doctor` and a refused `install` that writes nothing, without a terminal.
- **SC-002** · The packed package installs Orchestra 1.1.0 over the installed 1.0.0 on the owner's T3 Code 0.1.16 machine.
- **SC-003** · The first npm release is published and `npx @moudy99/orchestra@latest doctor` runs from the registry.
