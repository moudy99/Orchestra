# Design · Installing several orchestrations

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Decisions

1. **One registration, several files.** `scripts/setup-host.ts` gains a `workflows` table: name, file, module, define function. Every file carries the same `const orchestra = { registrationId, version }` marker, so the installer still has exactly one logical registration and `installer/windows/install.ts` keeps its "exactly one" rule. A registration is active only when every owned file equals its regenerated shim byte for byte.
2. **The 1.1.0 layout is an upgrade source, not a foreign file.** A host with only `orchestra-full-team.ts`, equal to the 1.1.0 shim, is recognised and upgraded. Any other single-file or partial layout is refused by name.
3. **One self-contained runtime bundle.** The library adapters import `zod`, and the payload should not grow a `node_modules`. `lib/orchestra-runtime.js` is one esbuild bundle exporting `defineOrchestra`, the request reader, the git head helpers and the file library store. The shim imports that one file, which keeps the payload list short and the shim readable.
4. **Pre-release versions.** Every phase that changes the payload uses `2.0.0-dev.<n>`, so installing a later phase never hits `payload-mismatch`. Both version checks accept `^\d+\.\d+\.\d+(-dev\.\d+)?$`. Phase 8 sets `2.0.0`.
5. **Seeding is idempotent and separate from installing.** `orchestra-lib seed` runs after registration and adds the starter only when the library is empty. `orchestra-lib publish` writes the snapshot into the built interface folder, which already refuses a folder it did not make.
6. **The patch table is data.** Every interface patch is one row: file, unique anchor, insertion, and a patch number that appears in the failure message. The table is fixture-tested, so a moved anchor fails in CI rather than on the owner's machine.

## Risks

| Risk                                         | Mitigation                                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A changed anchor in a T3 Code release        | `insertOnce` stops the build and names the patch; the table is the one place to fix                         |
| An upgrade leaves the old shim active        | Registrations are computed from all owned files; a partial layout is refused before anything is written     |
| The bundle drifts from the TypeScript source | The bundle is a build output; `selfTest` imports it and checks `workflowName` and that the starter compiles |
| A second seed adds a duplicate starter       | Seeding runs only when the library has no entries                                                           |
