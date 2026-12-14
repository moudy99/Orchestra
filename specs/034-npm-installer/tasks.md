# Tasks · Install Orchestra from npm with an interactive terminal

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## US1 · Install with one command

- [x] T001 [US1] `scripts/setup-ui.ts`: banner, checklist, spinner, choice and streamed build (FR-003).
- [x] T002 [US1] `scripts/setup.ts`: commands, environment checks and clearer refusals (FR-001, FR-002, FR-006).
- [x] T003 [US1] `scripts/package-extension.ts`, `extension/npm/README.md`: the npm package folder with no runtime dependencies (FR-005, FR-008).
- [x] T004 [US1] Install the packed 1.1.0 over 1.0.0 on the owner's machine and record it (SC-002).

## US2 · Check, inspect and remove

- [x] T005 [US2] Confirmation before uninstall in a terminal, never asking without one (FR-004).
- [x] T006 [US2] `tests/npm-installer.test.ts`: help, unknown command, failing doctor and refused install that write nothing (SC-001).

## US3 · Publish from GitHub

- [x] T007 [US3] `.github/workflows/publish.yml` with the tag check and trusted publishing (FR-007).
- [x] T008 [US3] First publish of 1.1.0, then the trusted publisher on npm, and `npx @moudy99/orchestra@latest doctor` from the registry (SC-003).

## Close

- [x] T009 README, register and handoff updated. `npm run check` passes.
