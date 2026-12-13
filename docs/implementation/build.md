# Implementation order and agent handoff

[Blueprint](../IMPLEMENTATION.md) · [Engine](engine.md) · [Storage](storage.md) · [Host](host.md) · [Acceptance matrix](../DELIVERY.md#acceptance-scenarios)

The [numbered queue](../../specs/QUEUE.md) now contains existing drafts. Use [the branch guide](../SPEC_HANDOFF.md) for those features. The creation example below is illustrative and does not replace their actual task IDs.

## First pull request

Use W02 with A04 and the stale-scope portion of A05. Work from the current main after checking existing spec branches. The objective is one reliable local decision, independent of T3 and paid models.

1. Create `tests/approve-scope.test.ts` and fail on a D1 response to D2. Add fixtures for denied actor, wrong project, unresolved scope, closed question, empty revision feedback and a valid D2 answer.
2. Implement `src/domain/approval.ts` with the [worked decision](engine.md#first-vertical-slice--approve-a-specific-draft). Check the existing domain behavior and preserve v1 compatibility.
3. Add a strict `src/adapters/contracts/answer.ts` decoder with a version discriminant, bounded nonempty IDs, safe natural-number versions and an allowlisted choice. Reject client actor, next step and permission fields.
4. Add `src/application/answer.ts` with one application-owned transaction contract and a fake in `tests/support/answer-store.ts`. Simulate a lost response, duplicate request and an injected failure. Assert the question, receipt, version, sequence and number of planned operations.
5. Run `node --test tests/approve-scope.test.ts`, then the [standard repository checks](../DEVELOPMENT.md). Document the examples and stop after one queued plan. Do not add a host SDK, SQLite, visual editor or real agent to this slice.

## Turn one row into one Spec Kit feature

Use the [specification backlog](../FULL_PLAN.md#specification-backlog) for boundaries, [acceptance matrix](../DELIVERY.md#acceptance-scenarios) for tests and [coding rules](coding.md) for implementation. This plan belongs to the planning branch until merged. If starting a feature from a main revision that lacks these documents, first make the approved plan available to that contributor or supply the selected text from the local planning branch. Do not accidentally include every planning commit in the feature PR.

### Selecting work

1. Read the [constitution](../../.specify/memory/constitution.md), [register](../../specs/README.md) and [handoff](../HANDOFF.md). Check the current worktree, local and remote branches and open PRs. An existing feature with the same behavior takes precedence over creating a second spec.
2. Pick a single row whose predecessors have evidence. Record which dependencies are fixture-only, live or blocked. Use one branch and folder named `NNN-short-slug` after checking the next unused number. Leave the feature directory override unset for new specs. Resume `001-t3-integration` for the existing host investigation.
3. Pick the primary actor, one user goal, a success example and the earliest boundary that could fail. State what is outside this change. Assign priority to each independently testable story. P1–P8 in the product plan identify product outcomes. A story's priority is a separate field.
4. Copy the following prompt and substitute the selected row and source IDs. Use [the local assistant commands](../DEVELOPMENT.md#work-with-either-assistant) with the appropriate prefix. Work through one feature at a time. No runtime installation depends on these skills.

```text
Use speckit-specify for W02a, Scope approval, in docs/FULL_PLAN.md.
Read the product boundaries, the decision and interview sections, and A04/A05
in docs/DELIVERY.md. Preserve the constitution. Limit scope to one user
decision on a displayed requirements draft and the resulting next action.
Write observable user stories for approval, revision, stale answers and repeated
submissions. Give each story a priority and an independent test. Identify actors,
records, permissions, invariants, failure outcomes, measurable success and exclusions.
Include the W and A IDs. Exclude the live host, paid calls, visual editor, Git writes
and actual planning. Keep framework, code and storage choices for the technical plan.
Surface only unresolved questions that materially change scope or acceptance.
```

### Outputs and review checkpoints

| Stage | Required contents for this project | Stop and correct when |
| --- | --- | --- |
| `speckit-specify` | `spec.md` with prioritized stories, Given/When/Then examples, edge cases, uniquely numbered requirements, affected entities, success measures, exclusions and assumptions. Cross-reference the original W and A IDs. | A requirement describes an implementation detail without a user outcome, an acceptance case is unmeasurable, or authorization is assumed. |
| `speckit-clarify` | Resolve material uncertainties about scope, trust or desired behavior. Record answers where future readers can find them. | An experiment could answer a technical question. Put that question into research with a falsifiable test. |
| `speckit-plan` | `plan.md` with before/after architecture, source paths, dependency rules, selected owner, trust boundary, state change, performance constraint, failure and rollback. Check the constitution before and after design. | A production choice depends on a missing W01 observation or introduces a second state owner. Document the fixture boundary instead. |
| Design artifacts | `research.md` for unresolved choices and evidence. `data-model.md` for identity, lifecycle and constraints. `contracts/` for wire examples where an interface exists. `quickstart.md` for reproducible verification and cleanup. | A credential, personal path, mutable production service or unapproved install is needed to run the offline example. |
| `speckit-tasks` | `tasks.md` ordered by prerequisites and story. Each checkbox has a task ID, story where relevant, concrete path, action and test outcome. Mark independent work parallel only when dependencies and files allow it. | One task requires a later task, an entire layer is scaffolded without a caller, or tests cannot show whether the story is complete. |
| `speckit-analyze` | Map each requirement to a story, task, test and evidence location. Resolve contradictions, missing failure paths and terminology drift. | An implementation change has no requirement, a guard has no negative test or an acceptance case lacks evidence. |
| `speckit-implement` and handoff | Work in task order. Update `progress.md` with date, task, files, command, observed result, evidence type and exact next action. Refresh the appropriate register, index and handoff. | A test or proof is still missing. Keep that task open and describe the obstacle. Never mark a host test complete from a fixture. |

### Worked decomposition of W02a

**Story 1, highest priority.** As the initiating user, I can approve the current complete requirements once so the team plans the intended change. Independent proof starts with a known draft and ends with a pending plan. Story 2 requests a revision instead. Story 3 covers lost acknowledgements and competing tabs. No model, provider key or writable workspace is needed for any story.

| Proposed requirement | Acceptance example | Test and invariant |
| --- | --- | --- |
| FR-01 · Exact subject | Given open Q2 for D2 and actor U, U approves D2 at its current version. | A04. Record one answer, one receipt and one plan intent. Q2 closes. |
| FR-02 · Trusted actor | A report says approved, a different user answers or the payload supplies an identity. | A04/A05. No state change. The caller cannot discover another project's question. |
| FR-03 · Current scope | Submit D1, the wrong Q, an old version, a closed question or a draft with unresolved decisions. | A04/A05. Reject without consuming Q2 or opening work. Preserve the displayed feedback. |
| FR-04 · Revision | U supplies nonblank revision feedback. Repeat with only whitespace. | A04. A valid revision reserves one interview and no plan. Empty feedback leaves the question open. |
| FR-05 · Replay | Lose the first accepted reply and send the identical request. Change the choice under the same key. | A04/A07. Return the original receipt for the duplicate. Reject conflicting reuse. No additional work. |
| FR-06 · Atomicity | Two tabs answer concurrently with different keys. Interrupt the winning transaction before commit. | A07/A08. One committed decision at most. On rollback the original question remains fully usable. |

**Example task sequence** for the technical plan. Copy into Spec Kit only after reviewing the actual feature and paths.

```text
- [ ] T001 Characterize the current approval trace in tests/approve-scope.test.ts.
- [ ] T002 [US1] Add failing allowed, wrong-user, wrong-draft and incomplete cases in tests/approve-scope.test.ts.
- [ ] T003 [US1] Implement the pure decision in src/domain/approval.ts.
- [ ] T004 [US1] Decode the strict answer envelope in src/adapters/contracts/answer.ts.
- [ ] T005 [US1] Test an accepted answer through tests/support/answer-store.ts and implement src/application/answer.ts.
- [ ] T006 [US2] Add revise and blank-feedback examples in tests/approve-scope.test.ts and implement the revision outcome in src/domain/approval.ts.
- [ ] T007 [US3] Inject a lost reply, changed request, rollback and a competing tab in tests/approve-scope.test.ts.
- [ ] T008 [US3] Resolve duplicate and stale requests in src/application/answer.ts and verify receipt ordering.
- [ ] T009 Run the source and emitted demo, record results in the feature progress.md and update docs/HANDOFF.md.
```

Use the [worked TypeScript fixture](engine.md#first-vertical-slice--approve-a-specific-draft) as an oracle for expected decisions. The fixture covers several future tasks. Introduce each behavior only when its failing test exists. Keep the first storage fake transactional by publishing a cloned working state only after a successful callback. Explicitly test that the failed callback did not modify nested arrays in the original state. W04 repeats those tests against the real selected authority.

## Implementation sequence by file

Paths below are proposed relative to `src/` unless a repository directory is given. Use a closer existing owner where one exists. Do not generate empty modules. Each row describes a technical walkthrough for the corresponding [backlog entries](../FULL_PLAN.md#specification-backlog).

| Package | First failing observation and implementation order | Completion and rollback boundary |
| --- | --- | --- |
| W01 | In `specs/001-t3-integration/` record the version matrix and unsupported cases. Probe the [host experiment](host.md#minimum-experiment) before creating `adapters/t3/probe.ts`. Capture capability, evidence, version and reason separately. | A negative result closes an experiment only. Remove the inert registration and compare with the control profile. |
| W02 | After the approval slice, add `tests/reports.test.ts`, `adapters/contracts/reports.ts` and `domain/evidence.ts`. First parse shape, then compare trusted assignment and head. Add one valid and two refused samples per report in the [matrix](engine.md#report-acceptance-matrix). | Replay existing v1 examples unchanged. A v2 error cannot fall through to a v1 parser. |
| W03 | Exercise missing and replaced parents in `tests/artifacts.test.ts`. Add `adapters/artifacts/store.ts` and `markdown.ts`. Call from `application/receive.ts` using a rooted artifact store. Stage bytes, hash, finalize and only then link. | Reopen after each interruption from the [storage recipes](storage.md#transaction-recipes). Discard only owned unreferenced staging files. |
| W04 | Drive `application/start.ts`, `run.ts`, `dispatch.ts`, `receive.ts` and `recover.ts` through a deterministic store in `tests/support/`. Add exactly one production adapter after the owner decision. Run the identical tests against both. | Compare event sequence, intent count, terminal state and receipts after every restart. Preserve the old schema on failed migration. |
| W05 | In `tests/progress.test.ts` supply 5, 5.1, mixed, duplicate and missing decisions. Extract verified behavior from `domain/decisions.ts` into `evidence.ts` and `progress.ts` one decision at a time. Permute tester completion order. | Match v1 valid traces. Enforce exact assignment sets, one join and one counter update per correction under replay. |
| W06 | In `tests/binding.test.ts` use two fake instances with the same model label. Resolve distinct permitted pairs in `domain/binding.ts`. Add `adapters/t3/models.ts` and `assignment.ts` when evidence exists. Keep attempt history in `application/dispatch.ts`. | Compare requested versus actual binding and input digest. Switch back to mocks if provider behavior cannot be observed. |
| W07 | Feed draft, answer and plan fixtures through `application/answer.ts` and `receive.ts`. Render the plan via `adapters/artifacts/markdown.ts`. In `tests/interview.test.ts` verify changed criteria, exact task coverage and dependency order. | The last output is one verified plan. A rejected plan leaves the approved draft intact. |
| W08 | Use `tests/workspace.test.ts` with a generated throwaway repository and an unrelated dirty file. Add `adapters/git/inspect.ts` and `commit.ts` behind a writer operation. Compare expected parent, allowed paths and observed tree. | A failure after commit must recover exactly once. Preserve ambiguous work and expose its location. |
| W09 | Add `tests/full-team.test.ts` using the [extended rename fixture](../FULL_PLAN.md#full-team-as-an-executable-acceptance-fixture). Connect only the tested application use cases at the composition root. Drive the same input after an interruption. | Compare final evidence, issue ledger, model switches, revision chain and number of writes. Keep `src/simulate.ts` callable independently. |
| W10 | In `tests/graph.test.ts` migrate a copy of the starter. Add `adapters/contracts/workflow.ts` then `domain/graph.ts`. Test missing inputs, dominance across a split, unbounded cycles, conflicting writers and snapshot stability. | Invalid edits return diagnostics with a node or port. The last valid revision can always be reopened. |
| W11 | Drive `application/library.ts` with two editors. Test `presentation/designer/reducer.ts` independently before binding the list and canvas described in the [designer guide](host.md#designer-and-library). | Undo, conflict resolution and reload preserve IDs. Graph and keyboard paths compile to the same plan. |
| W12 | Connect `presentation/composer/` to an injected client first. Prove single capture and preserved draft. Then bind `adapters/t3/surface.ts` if W01a passed. Verify the [interaction sequence](host.md#composer-interaction). | Remove the contribution and confirm identical ordinary chat behavior. Record actual supported builds. |
| W13 | Build `application/views.ts` from recorded events. Add `tests/views.test.ts` for gaps, duplicate messages and expired cursors. Bind `presentation/run/` and check project access again before report reads and export. | Delete the disposable projection cache and rebuild. Compare visible questions, counts, model attribution and report links. |
| W14 | Record owned paths, versions, registration and lifecycle stages in the installer manifest. Add `adapters/windows/` only for selected lifecycle responsibilities. Test the [upgrade matrix](host.md#windows-package-and-rollback) on disposable profiles. | Recover each interrupted stage, compare before/after inventories and prove a second uninstall is safe. |
| W15 | Collect the supported host matrix, signed package identity, acceptance references and known limitations in release evidence. Repeat with authorized real accounts and a clean project. | An unsupported host, unproved write recovery, missing activation or data-loss regression blocks release. Keep the last known compatible package available. |

## Evidence to leave for the next model

At each handoff record the branch and commit, selected W and A IDs, active spec path, last task proved, exact verification command, fixture or live context, changed contract versions, blocking assumption, safe rollback and one next action. A later model should be able to reproduce the failing case without the original chat. Keep sample reports synthetic. Do not commit user session data, credentials or account-specific logs.
