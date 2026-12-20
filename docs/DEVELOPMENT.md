# Developer setup

Orchestra uses Spec Kit for development. The application will consume team templates, independently of any contributor's development tools.

## Clean checkout

Use Git, Node.js 24.12 or a newer supported Node release, npm and PowerShell 7. The source uses Node's built-in TypeScript stripping. Python 3.11+ is useful for Spec Kit helpers. The checked-in skills are ready for Codex and Claude Code. You only need the assistant you intend to use.

```powershell
Set-Location C:\Repos\Orchestra
node --version
npm ci --ignore-scripts
npm run check
npm run demo
```

`npm run check` includes `npm run lint`, and Validation also runs lint as its own step. ESLint, `@eslint/js`, `typescript-eslint` and `eslint-plugin-sonarjs` are pinned in `devDependencies`, so `npm ci --ignore-scripts` installs them. The rules in `eslint.config.mjs` keep code simple: no nested ternaries, early returns instead of `else` after `return`, nesting at most 3 blocks deep, at most 5 parameters (group related values into an object), functions up to 60 lines outside tests, cognitive complexity up to 15, no non-null assertions outside tests, strict equality and `type` aliases. Fix a violation by extracting a named function or returning early. Do not disable a rule in code.

The demo uses fixture IDs a, b and c. It does not open T3, call a model, edit a repository or create commits. No API key, environment file or local service is required. Tests also run with `npm test`. The CI definition targets Windows and Linux. The desktop proof is Windows-specific.

## Select an existing spec

Run from the repository root in PowerShell on a feature branch with a spec folder. The example selects 001. Substitute the actual feature directory for other branches.

```powershell
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/001-t3-integration'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
Remove-Item Env:SPECIFY_FEATURE_DIRECTORY
```

The script saves a local pointer in ignored `.specify/feature.json`. Set `SPECIFY_FEATURE_NO_PERSIST=1` for a temporary check. An environment override takes precedence over the pointer. Select the correct spec before running a skill on an existing feature. When starting new work, leave that override unset.

## Work with either assistant

| Purpose | Codex | Claude Code |
| --- | --- | --- |
| New feature with user stories | `$speckit-specify` | `/speckit-specify` |
| Resolve material unknowns | `$speckit-clarify` | `/speckit-clarify` |
| Design and tasks | `$speckit-plan` then `$speckit-tasks` | `/speckit-plan` then `/speckit-tasks` |
| Verify alignment | `$speckit-analyze` | `/speckit-analyze` |
| Work through approved tasks | `$speckit-implement` | `/speckit-implement` |
| Transfer work | `$orchestra-handoff` | `/orchestra-handoff` |

Also available in both are `speckit-checklist`, `speckit-converge` and `speckit-constitution`. For small fixes within an existing requirement, use the existing spec, add a regression test and update its tasks. Avoid rerunning generators over a reviewed plan. Skills are instructions, not autonomous product agents. Start the assistant in the repository root and restart it after changing discovery paths.

## Stacked branches and review limits

- When a spec needs an unmerged predecessor, build it on the predecessor's branch and open its PR only after the predecessor merges.
- To move a spec onto main, create a branch from `origin/main` and cherry-pick only that spec's own commits. Resolve code conflicts by keeping both sides' intent, then run `npm run check`. Confirm that no `<<<<<<<` markers remain in any commit.
- `docs/HANDOFF.md` and `specs/README.md` conflict on almost every rebase. Rebuild them from main's version plus the spec's own entry instead of merging markers.
- Do not run Prettier over those two files or other existing docs. Main keeps compact Markdown tables, and reformatting them adds unrelated churn.
- While active, the automated reviewer reads about 60,000 characters of patch (it is [paused](PR_REVIEW.md#current-status-automated-review-paused) now). A larger PR gets a partial review that cannot pass. Before pushing, keep the diff under that size, for example by condensing review logs in `progress.md`. The reviewer reviews each head commit only once, so a new commit is needed after a partial result.
- Merge requirements cannot be bypassed. Fix every MEDIUM or higher finding, or explain a disagreement on the PR and change the code if the reviewer repeats it.

## Tooling maintenance

Spec Kit **1.5.0** was initialized with PowerShell scripts, Codex as default and Claude as an additional integration. A global `specify` may be much older. With `uv` installed, inspect the pinned CLI without changing the global version.

```powershell
$env:PYTHONUTF8 = '1'
$kit = 'https://github.com/github/spec-kit/archive/refs/tags/v1.5.0.zip'
uvx --from $kit specify integration list
```

For provenance, the initial commands in an empty project were `specify init --here --force --non-interactive --integration codex --script ps` and `specify integration install claude --script ps`. Never repeat a forced initialization as a normal setup step. Review upstream changes in a disposable checkout before upgrading. Keep the existing constitution, local instructions, active specs and [upstream MIT notice](../third_party/spec-kit/LICENSE). See the official [Codex](https://github.github.com/spec-kit/integrations/codex.html) and [Claude](https://github.github.com/spec-kit/integrations/claude.html) integration guides.

For custom development skills, edit `.agents/skills/orchestra-*/SKILL.md`, run `npm run skills:sync`, then `npm run check`. Sync only writes the matching Orchestra entrypoints. Each Spec Kit integration owns its own generated files. Run `git diff --check` and inspect staged files for profile details and secrets before committing.

## Release the quick button

A first install downloads a ready-made button when the payload has an overlay for the user's T3 Code version and its fingerprint matches the button sources. Remake the overlay whenever `extension/interface` changes and before every release, on a PC with that T3 Code version installed.

1. Set the release version in `scripts/payload-sources.ts`.
2. Run `node scripts/make-overlay.ts --t3 <T3 version>`. It builds the button with a placeholder entry, keeps every file that matches T3 Code's bundled client for the installer to copy locally, and writes `extension/interface/overlays/<T3 version>.json` and `.run/overlay/orchestra-button-<T3 version>.br`.
3. Commit the overlay JSON with the change.
4. After the merge, create the release as a draft, upload the `.br` file, then publish it, so npm publishes only once the download exists: `gh release create v<version> --target main --draft`, `gh release upload v<version> .run/overlay/orchestra-button-<T3 version>.br`, `gh release edit v<version> --draft=false`.

Start every release's notes with a bold **Install from npm** link to the [npm package](https://www.npmjs.com/package/@moudy99/orchestra) and the `npx @moudy99/orchestra@latest` command, as in v3.6.0, because GitHub's Releases box always opens the release page.

If the overlay is missing or stale, setup builds the button on the user's PC instead.

## Common failures

- **Unknown TypeScript extension** — check the Node executable selected by your shell. Use Node 24.12+.
- **Spec Kit cannot find the feature** — rerun the selection command above at repository root and check the task file exists.
- **Skills missing** — confirm both folders are in the checkout, check the client recognizes project skills and restart it. Run the pinned integration list command.
- **Host release missing** — record it as unverified. Do not change the user's update channel to make an experiment pass.
- **Model binding missing** — the default template intentionally has null bindings. The offline demo uses fixtures. A future live run must resolve actual provider/model pairs first.


## Framework and maintenance skills

Both assistants include orchestra-typescript, orchestra-zod, orchestra-react, orchestra-react-flow, orchestra-effect and orchestra-playwright. React, React Flow, Effect and Playwright skills prepare future integration work. Those packages are not dependencies of the offline core. Use orchestra-clean-architecture and orchestra-readable-code for organization, orchestra-spec-pr for branch scope and orchestra-docs to record each step. See [the complete inventory](../.agents/skills).

## Authoring Full Team

See [the library](../templates/full-team/README.md). Edit the manifest, definitions, system prompts or assigned skill files, then run `npm run team:build`. The output is the portable v1 JSON. `npm run team:check` compares it to the authoring files. Commit the source and generated file together. The prebuilt example requires no local model.

Use npm run build and then node dist/scripts/demo.js to verify the emitted application. See [the reviewer guide](PR_REVIEW.md) for the CI sequence.
