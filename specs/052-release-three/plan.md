# Design · Release Orchestra 3.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `scripts/payload-sources.ts` · the version becomes `3.0.0`. The payload of 3.0.0 is `3.0.0-dev.8` with [part 9](../053-save-in-thread/spec.md), which was reported after the version was set and before anything was published.
- `README.md` · the notice, the install steps, "Use it", the designer section, "Remove it", "Limits" and "Next" are rewritten for 3.0. The Full Team section and the simulator are unchanged.
- `extension/npm/README.md` · the same content as a short list. This file is the package's page on npm.
- `AGENTS.md` · one sentence in "What Orchestra is".
- The release follows [`publish.yml`](../../.github/workflows/publish.yml): a published GitHub release with the tag `v3.0.0` runs the checks, builds the package, compares the tag with the package version and publishes with npm trusted publishing.

## Rollback

If 3.0.0 is broken: `npm deprecate @moudy99/orchestra@3.0.0 "<reason>"`, `npm dist-tag add @moudy99/orchestra@2.0.2 latest`, and `gh release edit v3.0.0 --draft`. The two npm commands need the maintainer's npm login, because trusted publishing covers only `npm publish`. Someone on 3.0.0 who wants 2.0.2 back runs `npx @moudy99/orchestra@3.0.0 uninstall` first and then `npx @moudy99/orchestra@2.0.2`.
