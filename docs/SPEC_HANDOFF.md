# Start one Orchestra feature

[Queue](../specs/QUEUE.md) · [Spec register](../specs/README.md) · [Product plan](FULL_PLAN.md) · [Spec Kit walkthrough](implementation/build.md) · [Coding rules](implementation/coding.md)

## Working agreement

The current branch, `docs/orchestra-specifications`, gathers the baseline and all initial drafts for reading. Never use it as a PR base or send its complete diff for review. The numbered local branches each start at `a4d9c4d` on main. They contain the feature documents and their own handoff and register entry. The shared product roadmap is still on `docs/orchestra-product-plan`. These are local branches. A clone from GitHub alone does not include them.

**Start with 007.** The goal is one trusted answer for a particular requirements revision. Stop at a reserved next action. Test the decision without a live provider, editor, persistent database or a second scheduler. The offline runner and near-term user-facing model do not require any Spec Kit dependencies.

## First checkout

Run from the root in PowerShell. Inspect the current status and preserve any uncommitted work before switching. Replace the name with the exact branch from the queue for later work.

```powershell
git status --short --branch
git fetch origin
$feature = '007-approve-scope'
git switch $feature
git log --oneline origin/main..HEAD
git -c user.name=Moudy-Agent -c user.email=101123413+moudy99@users.noreply.github.com rebase origin/main
$env:SPECIFY_FEATURE = $feature
$env:SPECIFY_FEATURE_DIRECTORY = "specs/$feature"
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
```

Each prepared branch adds one entry to `specs/README.md` and `docs/HANDOFF.md`. After previous features merge, a rebase may report an overlap at the ends of these files. Keep the already merged register entries, add the current one exactly once, and update the handoff to name the next unblocked task. Inspect actual conflicts before continuing. Do not discard another feature’s changes or force-update a shared branch.

Use a fresh shell or clear the three feature variables after changing branches. The explicit selection above takes precedence over any existing local feature pointer. Never start a second spec directory for an existing feature.

## What a new contributor should read

1. On the feature branch, read `AGENTS.md`, the constitution, its spec, requirements checklist and progress log. Check prerequisites against the current main history. An earlier number alone does not prove a predecessor was implemented.
2. Inspect the technical plan, research, data model and behavior contract. Review the source before adding any path proposed in the plan. Read local context without switching branches using `git show docs/orchestra-product-plan:docs/IMPLEMENTATION.md` or `git show docs/orchestra-product-plan:docs/implementation/coding.md`.
3. Check `analysis.md` against the actual files. Run `$speckit-analyze` for alignment. If the user outcome changes, clarify or update that feature before implementation. Keep product requirements, implementation choices and tests distinct.
4. Start `$speckit-implement` at the first open task. Demonstrate each failure, implement the smallest rule and verify through the public boundary. Update the progress log with commands, evidence and limitations. Use the selected feature’s quickstart for its specific cases.
5. If a supported host interface is missing, record a failed or inconclusive experiment. Preserve official T3 files and settings. Keep simulated acceptance separate from live evidence. Obtain explicit permission before installation, account changes, billable calls or publication.
6. Run the source and compiled tests below. Review the file list against current main. A PR may add exactly one new `spec.md` matching its branch. Keep the diff within the reviewer’s current coverage limits. Separate larger work into smaller approved features before publication.

```powershell
npm ci --ignore-scripts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
git diff --check
git diff --name-only --diff-filter=A origin/main...HEAD -- 'specs/*/spec.md'
```

## First implementation acceptance fixture

Use the [worked decision](implementation/engine.md#first-vertical-slice--approve-a-specific-draft) and [007 contract](../specs/007-approve-scope/contracts/behavior.md). In a numbered checkout, read the reference with `git show docs/orchestra-product-plan:docs/implementation/engine.md`. The following short names stand for real validated IDs and digests in the decoder tests.

Start every row independently with project P, trusted owner U, run R, open question Q2 on draft D2, version 8, no blockers, zero receipts and zero intents. Supply actor identity only in the test's authenticated context. Compare state and planned effects, not only a return value.

| Case | Action | Expected outcome |
| --- | --- | --- |
| US1 | U approves Q2 at version 8 using key K | One closed question, one receipt, one pending Planner intent, no model invocation |
| US1 | Replay K unchanged after success | Return the stored reply even though version 8 is now stale. Do not append a second event. |
| US2 | Reuse K for revise after approval | Key conflict. Preserve the original receipt and intent. |
| US2 | Supply a client actor, a foreign project, another owner or a model approval | Reject at decoder or authorization. Do not reveal a foreign draft. |
| US2 | Submit Q1, D1 or version 7 individually | Stale. Q2 stays open. |
| US2 | Set one unresolved item and approve | Incomplete. No receipt or reservation. |
| US3 | Revise with whitespace, then with a specific missing criterion | Refuse whitespace. Accept the second answer with one pending interview and no Planner action. |
| US3 | Concurrently approve and revise using different keys | Exactly one winner. The other sees stale state. The final state matches the winning choice. |
| US3 | Interrupt immediately after adding a pending action to the fake transaction | Restore the complete starting state. A retry can succeed once. |

## Decisions between features

| Checkpoint | Evidence required | Work available if blocked |
| --- | --- | --- |
| 001 and 024 | Record independent host surface and durable-owner verdicts. A negative verdict is an acceptable investigation result. | Use offline report, correction, graph and editor fixtures. No live writes. |
| 025 through 026 | Verify one owner and its recovery contract. For local ownership, integrate 052 before 026. For host ownership, record why 052 is omitted. | Run the in-memory conformance cases. Avoid a second scheduler. |
| 031 through 033 | Demonstrate the programmatic rename journey, both correction routes and final evidence integrity. | Keep incomplete verification visible and exercise the negative cases. |
| 041 through 044 | Verify supported registration and exclusive submission on the bundled composer. | Keep ordinary T3 usable. Leave native acceptance open. |
| 053 through 056 | Obtain separate authorization for installation and any paid pilot. Require upgrade, uninstall and compatibility evidence on every claimed pairing. | Record unsupported builds and retain the previous verified package. |

## Handoff after a merge

Use the repository's author identity and rebase policy. Publish only the selected feature branch when authorized. PR validation includes Windows, Ubuntu, scope and the published review. Automatic rebase is enabled for eligible owner PRs. Keep unfinished work local or as a draft if authorized. Do not mark a task done based solely on a plan, a green template check or a passing simulation when a live outcome is required.

After the merge, fetch main and verify the exact behavior and completed task IDs. Inspect the queue for a row whose required predecessors have all passed. Start that numbered branch from its existing draft using the checkout flow above. For a local execution owner, insert 052 immediately after 025. For a proven host owner, record 052 as inapplicable. If execution is unsupported, continue only independent offline work. Maintain a single active implementation per feature.

## Copyable instruction for the next model

> Work on `007-approve-scope` from its existing local draft. Read the constitution, then the feature’s progress, spec, plan, research, contract, data model, quickstart, tasks and analysis. Review the current diff from main and rerun Spec Kit alignment checks. Start at T001. Implement only the authenticated draft decision, revision feedback and one transactional next intent in an offline fixture. Demonstrate stale, denied, conflicting, duplicate and interrupted cases. Record evidence for each task and preserve the v1 demo. Prepare one feature PR only if publication is authorized. Report the next unblocked spec without claiming the host or engine is complete.
