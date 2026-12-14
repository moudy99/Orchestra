# Implementation plan · Ship the live Full Team extension for Windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Summary and dependencies

**Predecessors** — [001](../001-t3-integration/research.md) for the host findings, [002](../002-full-team/spec.md) for the template, [031](../031-records-and-install/spec.md) and [032](../032-qualify-pilot/spec.md) for the installer core. The offline application layer from 007 to 030 is not wired in: T3's workflow engine is the journal, and its workflow view shows progress.

## Technical context

Strict TypeScript with explicit `.ts` imports on Node 24. The workflow runs inside T3 Code's server, which injects `T3`, `Effect`, `Schema` and `Option`. Orchestra's code never imports them. A one-line-per-concern workflow file in the T3 workflows folder passes them in, so the logic stays in type-checked and testable modules.

## Build order and boundary decisions

1. `src/adapters/t3/runtime.ts` — Structural types for the injected host so the adapter needs no `any` and tests can supply a fake.
2. `src/adapters/t3/briefs.ts` — Role briefs from the template's system prompts, result schemas and the request schema. Every brief marks its inputs as data.
3. `src/adapters/t3/stages.ts` — One generator per step. Each turns agent results or an answer into one domain event, or a hold with a reason.
4. `src/adapters/t3/full-team.ts` — Registers `orchestra-full-team`, loads the request, resolves the starting commit and loops over `decide` from `src/domain/decisions.ts`. A pause retries once for stale or incomplete results, then asks the user.
5. `src/adapters/t3/requests.ts` and `src/adapters/git/head.ts` — Read a request by ticket name from one folder, and resolve a ref to a commit with Git.
6. `extension/` — The analyst's entry instructions, the start helper, the Orchestra button and the script that builds the interface from the matching T3 tag.
7. `scripts/setup-host.ts` and `scripts/setup.ts` — The Windows implementation of the installer ports from `installer/windows`, and the command line of the installer.
8. `scripts/package-extension.ts` — Collects the payload, writes the manifest and builds the single executable with Node's single executable support.

## Decisions

- **Request file instead of a JSON argument.** Requirements contain quotes, angle brackets and percent signs that Windows shells rewrite. The command carries only a ticket made of letters, digits and hyphens.
- **Trust Git, not the report.** Run 2 on the real host showed an implementer reporting a commit that did not exist. The workflow now resolves the branch tip itself.
- **Pause as a question.** T3 has no paused state that a workflow can enter and leave on purpose, so a pause is a retry-or-stop question. A failed agent pauses the same way.
- **Approval from the app only.** T3 stamps an answer given in the app with the client session. A command-line or tool answer has none, so an approval without it is refused.
- **No second writer.** A failed implementer may already have committed. Another model is never started behind it: the run pauses and the retry continues the same thread.
- **Local interface build.** T3's trademark policy forbids publishing a custom build under its branding. Building on the user's machine publishes nothing. The installer builds by default and `--no-interface` skips it.
- **Unsigned pilot.** No code-signing certificate is available. The installer says so and verifies each file against its manifest. The release publishes the executable's SHA-256.

## Risks

A T3 Code update can change the workflow interface or the composer source. The installer refuses unlisted versions, and the interface build stops with a clear message when the composer no longer matches.
