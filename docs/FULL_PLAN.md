# Orchestra · Your full engineering team inside T3 Code

[Documentation index](README.md) · [Handoff](HANDOFF.md) · [Delivery sequence and acceptance tests](DELIVERY.md) · [Existing specs](../specs/README.md)

**Building Orchestra?** Start with the [implementation blueprint](IMPLEMENTATION.md). It maps this plan to files, interfaces, transaction boundaries, storage, UI components and an [ordered first change](implementation/build.md).

**Product plan · 12 December 2026 · Before specification.** This document describes what a team should be able to deliver, the decisions that protect users, and the evidence needed to ship. The [delivery guide](DELIVERY.md) breaks it into independently testable changes. Its work IDs are stable references for future specs. They reserve no branch numbers.

A developer installs Orchestra once, opens their existing T3 project, chooses **Orchestra → Full Team** beside the model picker and describes a feature. They clarify the scope once, approve a specific draft, then follow real work in the thread. Every specialist receives the relevant evidence from the previous step. The developer finishes with a local, reviewed, tested change and a report that explains what was delivered, what remains uncertain and where to find the evidence.

**The first release decision is whether a separate Windows installer can contribute that control to the bundled composer.** This is unproven. In parallel we can prove how the team behaves on fixtures, without changing the official app. Do not sell a different launch experience as fulfillment of that decision.

## Read by responsibility

| I need to decide | Start here |
| --- | --- |
| What users were promised and what exists | [Product boundaries](#product-boundaries) |
| Where T3 ends and Orchestra starts | [Host proof](#host-proof) and [Architecture](#architecture) |
| How someone starts, edits or follows a team | [Product journey](#product-journey) and [Workflow authoring](#workflow-authoring) |
| Who receives which evidence and why work repeats | [Full Team](#full-team) and [Worked example](#worked-example) |
| What happens on limits, crashes, scope changes or concurrent writes | [Execution](#execution), [Models and permissions](#models-and-permissions) and [Workspace safety](#workspace-safety) |
| How to persist, reopen, redact or delete a run | [Data and evidence](#data-and-evidence) |
| What to build next and how to demonstrate it | [Delivery guide](DELIVERY.md) and [Release](#release) |

## Product boundaries

| ID | Outcome that defines success | Evidence required |
| --- | --- | --- |
| P1 | One independent Orchestra installer, official T3 Code on Windows, original frontend and update channel | Clean install, first normal launch, host upgrade and removal on a disposable profile |
| P2 | An off-by-default Orchestra control in the composer with saved flows, Full Team and Create workflow | Side-by-side ordinary chat and team traces with unsent text, attachments and chosen model preserved |
| P3 | Users build named teams, assign agents and ordered alternatives per step, edit instructions and skills, branch, join and repeat safely | Round-trip a custom graph, reject unsafe graphs and replay the saved revision |
| P4 | Full Team clarifies requirements, gets human approval, plans in Markdown, implements, reviews, scores, tests, validates and reports | One witnessed run including both correction paths and a final criterion-by-criterion report |
| P5 | On verified provider capacity failure another approved model can continue the affected assignment | Audit of requested and actual models, handoff hash, retries and exactly one implementation effect |
| P6 | Normal chat shows current work and model identities. Workflow, Artifacts and History explain the same run | Reconnect mid-run, show two simultaneous testers, reopen the exact prior version after editing the template |
| P7 | Developers retain ownership of files, approvals, costs and publishing | Negative tests for denied tools, foreign changes, stale reports, repeated requests, secret leakage and unexpected publication |
| P8 | A second host can later get its own native integration | T3 dependencies stay outside domain logic. A second installer, universal host API and shared installer are deferred |

The first user is an individual working in a local Git repository with a T3 project and configured providers. A maintainer authors reusable flows. An operator needs to recover a paused run without losing work. A contributor needs reproducible fixtures and a small change they can verify without paid accounts. Remote workspaces, multi-user approval policy, marketplace distribution, cloud synchronization, generalized background schedules and team billing are later decisions. Do not assume local filesystem access to a remote host.

**Three separate systems share vocabulary.** The product runs user-defined teams. This repository uses Spec Kit, contributor skills and PR checks to develop that product. GitHub's GLM review and optional Neon repair concern this repository alone. A MEDIUM threshold in CI does not change Staff's 0–10 scoring, and a product's Final Reporter never acquires permission to merge. The Full Team defaults ship as editable product assets. Contributor skills and Spec Kit remain development dependencies.

### Current evidence

| Verified starting point | Consequence for implementation |
| --- | --- |
| [Authoring library](../templates/full-team/README.md), [manifest](../templates/full-team/workflow.json), [compiler](../scripts/compile-team.ts) and [portable template](../templates/full-team.json) | Nine roles have definitions, independent prompts and two skills each. The compiler combines instructions and ordered skills into v1. Model slots are unbound. Verify live provider capabilities before assigning real work. |
| [Team validator](../src/domain/team.ts) and [schema](../src/adapters/team-schema.ts) | Full Team v1 fixes identity, routes, threshold and permission classes. It cannot express arbitrary user graphs. Preserve this validation while building a separate versioned authoring contract. |
| [Decision rules](../src/domain/decisions.ts), [event decoder](../src/adapters/events.ts), [replay](../src/application/replay.ts) and [example](../scripts/example.ts) | Ordered synthetic events test control flow. A draft string, short head and boolean published flag cannot authenticate an approval, prove a Git write or establish a real file. Model selection is independent of replay. |
| [Interactive walkthrough](full-team.html) and [workflow guide](FULL_TEAM.md) | Demonstrate the intended rules. They do not run a provider or modify a project. |
| [Spec 001](../specs/001-t3-integration/spec.md) and [initial evidence](../specs/001-t3-integration/research.md) | The integration investigation remains open. No production adapter, installer, graphical builder, durable runtime, live approval or product Git effect has been demonstrated. |

## Host proof

### Versioned evidence

On 12 December 2026 the running Windows desktop executable reported **0.1.15.0**. A read-only check of the packaged app and server package manifests found **t3code 0.1.15** and **t3code-server 0.1.15**. The earlier 0.1.14 record remains a historical observation. A packaged version does not identify a separately connected server. Capture the active server independently in a test profile. No profile settings, installation files or channels were changed for this plan.

| Surface on [v0.1.15](https://github.com/pingdotgg/t3code/releases/tag/v0.1.15) | What source supports | What a live experiment must establish |
| --- | --- | --- |
| [Composer bar](https://github.com/pingdotgg/t3code/blob/v0.1.15/apps/web/src/components/chat/ComposerControlsBar.tsx) and [model controls](https://github.com/pingdotgg/t3code/blob/v0.1.15/apps/web/src/components/chat/ComposerModelEffort.tsx) | The inspected controls render host choices. No documented independent global contribution contract was identified in these files. | How to register an action, preserve composer state, listen for changes, show views and remove the registration using supported interfaces. A negative finding is valid. |
| [Workflow guide](https://github.com/pingdotgg/t3code/blob/v0.1.15/docs/user/workflows.md) and [authoring contract](https://github.com/pingdotgg/t3code/blob/v0.1.15/skills/t3-workflows/SKILL.md) | Labs workflows document checkpoints, human questions, child threads, typed results and retries. A failed or interrupted agent may be retried by the host. | Which options are enabled, whether approval identity and actual model can be proved, and how to prevent a second write on a host retry. Enabling Labs is an extra step. |
| [ACP setup](https://github.com/pingdotgg/t3code/blob/v0.1.15/docs/user/providers-acp.md) | A provider can expose its own model choices and commands. | Measure user setup and what appears when a different provider is selected. A provider-specific entry cannot establish P1–P2. |
| [Custom frontend proposal](https://github.com/pingdotgg/t3code/pull/51214) | Separate frontend work exists upstream. | Treat a trusted replacement as a different product decision. Never silently switch the user's frontend or update channel. |

### Experiments and the stop decision

1. Record release tag and commit, local and connected versions, package identity, profile type, enabled features, OS build and provider types. Use a disposable Windows account and fixture repository. Capture a normal chat, model selection, attachment, restart, existing session and update preference. Keep a redacted baseline.
2. Search the matching release for documented contribution discovery, lifecycle, permissions, supported extension directories, signed manifests and compatibility guarantees. Trace from discovery to rendering and removal. A React component alone is insufficient. If no documented route is found, write down what was searched, file an upstream design proposal only when authorized, and stop the installation experiment.
3. If a supported route exists, build the smallest inert button. Install independently with T3 both closed and open. Observe first visibility, required restart, location beside the model control, keyboard use, disabled mode, existing project and new thread. Record any extra user action. A mandatory manual configuration step fails the original no-setup experience. No patching, injection, proxy interception, trust edits or private database writes.
4. Separately exercise two mock agents with different models, a typed handoff and a human question. Capture one actual model identity per event. Kill the session before dispatch, during work and after external acknowledgement. Recover, cancel and deny a tool. Check which actor owns retries, limits and thread correlation. Repeat with one simulated write identified by a durable operation key.
5. Upgrade the host through its supported mechanism in the test environment. Reopen old runs and verify ordinary chat. Remove Orchestra, launch again and compare the baseline. Document any change that cannot be undone.
6. Publish an internal compatibility row per tested build with setup count, control location, prompt capability, write containment, stream events, recovery, updater, rollback and evidence. Classify each as observed, source-only, unavailable, blocked or unknown. Do not combine a nightly UI result with a stable runtime result.

**Decision A — surface.** Prefer documented registration. If unavailable, the narrow upstream request is a versioned composer contribution, a panel destination, lifecycle and permission events, a stable thread context and an uninstall contract. Seek explicit product approval before shipping a provider, command, external app or trusted frontend alternative. The original target stays open.

**Decision B — execution.** Prefer a T3-owned run only if it passes the recovery, model, cancellation, permission and reporting tests. Otherwise assess a per-user local runner with supported T3 operations. A runner cannot create an unsupported composer location. If neither boundary is safe, retain the offline demo and publish the exact blocker. These decisions are independent.


## Product journey

### First use and normal chat

1. The installer names what will be installed, what it can read and which versions are supported. The user keeps their installed T3 application. If activation is unavailable, show the reason and preserve normal chat. Never display a false installation success.
2. An existing thread opens in its existing mode. **Orchestra** is the product name and the visible control. Show a labeled selected state near model and input controls. Do not consume keyboard shortcuts, send messages or start billing on toggle. Keep the previous ordinary model, draft, selection and attachments in the host.
3. Enabling opens a picker with **Full Team**, recent saved workflows, search, **Create workflow** and **Manage**. A workflow preview shows role order, configured models, missing capabilities, writable steps, possible handoff destinations, time and correction ceilings. Model assignments for a team remain separate from the ordinary chat selector.
4. Before sending, show project, workspace, branch, current commit, uncommitted state, agent access, providers receiving data, unavailable attachments and any known costs. Explain unknown costs. Offer bind models, remove unsupported input or return to editing. No partial submission. Missing required credentials or absent access keeps the draft intact.
5. Send reserves one run keyed to the original user action. Disable repeated submission while awaiting acknowledgement. On timeout, retrieve the reserved run before creating another. Only clear the draft on accepted start. A deliberate second run gets a new identity and fresh approval.
6. Switching Orchestra off changes subsequent composition. While a run exists, show **Keep running**, **Pause** and **Cancel run** separately. Leaving a tab never cancels work. Existing run messages remain linked to their workflow. An ordinary follow-up cannot accidentally answer an approval.

### Live surfaces

| Surface | Essentials | Edge behavior |
| --- | --- | --- |
| Chat | One chronological narrative in the familiar thread. Show role display name, step, actual provider/model, current activity, final response and link to supporting thread or artifact. | Distinguish planned, requested and verified model. Show unknown if unreported. Collapse verbose output, keep reports visible, preserve selection and scroll. No private reasoning or secret-bearing terminal dumps. |
| Workflow | Display the pinned graph or equivalent ordered list. Highlight completed path, running nodes, joins, elapsed time, round, remaining budgets and next eligible actions. | A repeated step has history for each visit. Display parallel cards independently. Blockers explain which evidence is missing. A graph redraw never changes execution. |
| Artifacts | Group Markdown reports, structured data, checks and diffs by role, visit and commit. Link upstream and downstream evidence. | Missing or changed files show integrity failure. Disable unsafe links and active content. Show redacted previews before export. |
| History | Project-scoped runs with workflow revision, status, initiator, start, duration, head, roles and available usage. Filter by date, status, team and text. | Reopen read-only after template deletion. Distinguish resume, retry, rerun from snapshot and start with latest. Show unavailable project, detached host or removed report explicitly. |
| Settings | Provider bindings, default team, project permissions, local data location, retention, compatibility and diagnostics. | Show inherited values and the effective restriction. A changed setting applies to new runs. Revoked access takes effect immediately. |

When Functional and Regression run together, show two badges and two states. Never let a late event from an earlier role change the main model selector. A fallback shows the previous attempt and reason alongside the new binding. The current human question has a stable location in Chat and Workflow. Answering it once closes all copies. On reconnect, show the last known state and a reconnect indicator until the event gap is filled.

### Workflow authoring

The goal is a visual editor a developer can use without writing orchestration code. Offer a blank workflow and **Duplicate Full Team**. Ship a read-only baseline with an editable copy so updates never overwrite a user's version. Save drafts locally even while invalid. Publish a new immutable local revision only after validation. Publishing a template to the local library never sends it to GitHub.

**Library.** Create, search, rename, duplicate, archive, restore, import, export and compare revisions. Display a stable ID separately from a mutable name. Trim names, reject blank or confusing duplicates within the same project and offer a distinct copy name. Keep references by ID. Show affected drafts and active runs before deletion. Archive by default when history refers to a workflow. A second editor saving a stale revision must choose compare or save a copy.

**Editor.** Put templates and node choices on one side, canvas or ordered list in the center and the selected node's settings beside it. Provide keyboard add, connect, move, reorder, remove, zoom-to-selection and undo/redo. A drag action must have a keyboard equivalent. Preserve unsaved work across reload. Confirm destructive removal of an assigned role or connected branch. Link each validation error to a control and explain the valid alternatives. Support long names, text scaling, high contrast, narrow windows and screen-reader descriptions of conditions and joins.

**Role and step inspector.** Each agent has a stable ID, display name, responsibility, system prompt, ordered scoped skills, default model and ordered alternate models, input bindings, output contract, timeout and maximum permission. A step can select multiple agents and override name, instructions and binding for that assignment. Show inherited values, local overrides and a reset action. Preview exactly what the provider receives after template expansion with example data. Distinguish real system instructions from a user-level brief. Refuse a step that explicitly requires an unavailable system channel.

**Graph contract for future specs.** Keep layout, names and coordinates separate from execution. Use a versioned declarative document with workflow ID, revision, entry, roles, assignments, nodes, typed edges, report contracts, limits and display metadata. Export model references without account identifiers or credentials. Reference assets by relative path and content digest. Validate imports as untrusted data, accept no executable conditions, and show newly requested capabilities before activation.

| Node | Inputs and transition | Invalid examples |
| --- | --- | --- |
| Agent | One assignment, named inputs and typed report. Proceed only on validated outcome. | Unbound required model, unknown skill, report schema mismatch |
| Human decision | Named approver, question, immutable subject digest and explicit outcomes | Model response presented as human approval, expired subject |
| Branch | Allowlisted comparisons against typed upstream fields, one deterministic outcome and an explicit unmatched path | Arbitrary script, ambiguous priority, missing field treated as false |
| Parallel group | Snapshot the selected assignments and shared read-only inputs, create separate invocation IDs | Two writers on one workspace, duplicate assignment IDs |
| Join | Wait for every declared required child at the same revision and retain provenance | Missing branch, optional result used as required, mixed heads |
| Bounded repeat | Named reason, counter, entering edge, exit condition, finite cap and visible exhaustion state | Cycle with a bypass around the increment, missing exit |
| End | Terminal type and required evidence | Success reachable before mandatory approval or final report |

**Validation order.** Parse version and sizes, validate asset paths and digests, resolve identifiers, check reachability from the single entry and ability to reach an outcome, validate shapes and permissions on every route, then verify joins and cycle bounds. Remove declared budget-consuming back edges and require the remaining graph to be acyclic. Check that every repeat has an exit. Reject unknown versions without changing the previous library. Resolve actual host capabilities again at launch. An imported graph cannot bypass write authorization through renamed roles.

Keep v1 readable. Introduce a separate compiler for the editable format with a migration fixture from the bundled Full Team. Compare both execution traces over the same input corpus. Altering positions must preserve the execution digest. Changing an instruction, skill order, branch, permission, model or limit must change it. Retain the previous compiled revision for rollback. A migrated template must never mutate an active run.

## Full Team

The [authoring manifest](../templates/full-team/workflow.json) defines the built-in workflow. The [role directory](../templates/full-team/README.md) links all nine role definitions, system prompts and eighteen role skills. Staff is reused twice. The user is a distinct human participant. The following describes the live behavior to build around the existing fixture.

```mermaid
flowchart TD
    A[Analyst clarifies request] --> B{User confirms draft?}
    B -->|Revise| A
    B -->|Approve| C[Planner writes versioned plan]
    C --> D[Implementer creates local commit]
    D --> E[Reviewer checks current head and earlier fixes]
    E --> F{Staff scores every finding}
    F -->|Any score above 5| J{Budget and progress available?}
    F -->|All at most 5| G[Run assigned testers independently]
    G --> H{Staff evaluates all reported bugs}
    H -->|Any valid bug| J
    J -->|Yes, pass accepted IDs| C
    J -->|No| K[Pause with evidence]
    H -->|All accounted for and no valid bugs| I[Reconcile evidence and save final report]
```

### Handoff obligations

| Step and actor | Receives and does | Must hand off |
| --- | --- | --- |
| Interview · Requirements Analyst | Request, approved attachments, project conventions, earlier answers. Ask focused questions about users, examples, permissions, excluded behavior, failure handling, testability and constraints. Avoid asking twice. | `requirements.md` with revision, goal, assumptions, explicit exclusions, unanswered blockers and numbered acceptance criteria with observable examples |
| Confirm · User | See the exact draft and a diff from the previous one. Choose approve, revise with feedback, or cancel. | Authenticated decision tied to project, run, user, question ID, draft digest, timestamp and granted scope. A response to a superseded question has no effect. |
| Plan · Planner | Approved criteria, actual repository head, architecture, previous plan and accepted issue IDs. Read relevant files before proposing changes. | `plan.md` with impact map, ordered tasks, dependencies, affected contracts/files, test commands, failure cases, rollback and a mapping from each criterion or accepted issue to work and evidence |
| Implement · Implementer | Exact plan, permissions and expected parent revision. Work on an isolated branch, run scoped checks, inspect staged changes and create an authorized local commit. | `implementation.md` with parent/head, changed files, rationale, tests and exit results, outstanding concerns and attempted issue IDs. Unverified changes cannot be marked fixed. |
| Review · Code Reviewer | Approved scope, implementation report, current diff against original base, latest change and earlier issue ledger. Check regressions and evidence for prior fixes. | `review.md` with one stable ID per issue, observed trigger, expected and actual behavior, path and location, consequence, evidence and smallest useful correction. Record a positive empty result when appropriate. |
| Score · Staff Engineer | Every review finding for this head and prior dispositions. Evaluate evidence independently. | `evaluation.md` in the score step folder with a numeric 0–10 score, rationale, references and disposition per ID. Only items **strictly above 5** go to the Planner. A missing or ambiguous decision pauses. |
| Test · Functional Tester | Same approved criteria and reviewed head, clean fixture data. Exercise happy paths, validation, boundary values and permissions. | `functional.md` with per-criterion outcome, environment, steps, evidence and reproducible defects |
| Test · UI and UX Tester | Same head and relevant user journeys. Test keyboard, input preservation, layouts, disabled actions, reload and navigation. | `ux.md` with observed states and sanitized evidence. If no UI applies, record a scoped reason that must be accepted before coverage is complete. |
| Test · Regression Tester | Original baseline, new head, impact map and prior issue IDs. Compare neighboring behavior and rerun earlier reproductions. | `regression.md` with baseline comparison, commands, failures and regressions distinguished from pre-existing defects |
| Validate · Staff Engineer | All required test reports at the same head. Reconcile duplicates without losing source reports. | A separate `evaluation.md` under validation. Each distinct bug needs valid, invalid with rationale, or unresolved pending evidence. Every valid bug returns to planning regardless of severity. |
| Report · Final Reporter | Latest approved scope, all implementation commits, gate results, residual issues, model attempts and artifact index. | `final-report.md` and machine-readable summary with criterion evidence, verified head, commands, advisory findings, rejected bugs, limits, manual work remaining and how to inspect or undo changes |

### Correction and completion rules

- On a mixed review batch, send only accepted IDs to the Planner and preserve lower scores for the final report. A score of 5 passes and 5.1 blocks. Reject strings, missing scores, out-of-range values, duplicated IDs and wrong-head evaluations. A clean review requires an explicit empty result and an empty matching Staff decision.
- The Planner appends a new revision with root cause, solution, tests and risks for each accepted item. Changes outside the approved scope require a new interview and confirmation. An implementation adds a new commit. The next review inspects the latest delta **and** the accumulated change from the approved baseline.
- A test group may contain one tester or many. Snapshot membership before dispatch. Gather reports in any order. A tester can finish all assigned checks and find bugs. A crash, skipped mandatory check or incomplete environment is a coverage gap. Retry only unfinished assignments on an unchanged head. New code invalidates all prior coverage and review.
- Group duplicate bugs by stable ID and evidence. Keep each tester’s reproduction and original ID as an alias. Never merge merely because two titles match. Carry unresolved issues across file moves and renamed reports. If identity is unclear, ask Staff for a mapping or pause. A missing repeat finding cannot close an earlier accepted issue.
- A valid bug must take the complete planning, implementation, review, scoring and testing route. A proven false positive can close with rationale. An inconclusive reproduction requests evidence. Never convert uncertainty into an invalid bug.
- Finish only when the current draft is approved, the final head equals the reviewed and tested head, every required criterion has evidence, every accepted item has a disposition, all required testers completed and the verified final artifact exists. Save and show the local result. Push, PR creation, merge, deployment and release remain separate user-authorized operations.

### Worked example

A developer requests “let users rename a saved workflow.” The analyst asks whether names are unique, what happens to active runs and how blank input behaves. The approved second draft says trim whitespace (AC1), reject duplicate names in the same project (AC2), and preserve the original name in existing run history (AC3). Export format changes are excluded.

| Visit | Evidence | Next action |
| --- | --- | --- |
| Plan 1 → commit A | The planner maps AC1–3 to validation, save and the history view. The implementer tests the save path. | Review A |
| Review A | R1 allows a case-only collision, score 8. R2 requests shorter wording, score 5. | Send R1 only. Keep R2 as advisory. Consume one review round. |
| Plan 2 → commit B | Add the collision check and regression. A reviewer verifies R1 on B. | Score passes. Start all testers on B. |
| Test B | Functional and UI both report history changing after refresh. Regression reproduces the same defect. Staff groups the reports as B1 and confirms AC3 is violated. | Consume one QA round and send B1 to planning. |
| Plan 3 → commit C | History reads the immutable snapshot. Reviewer independently verifies the accumulated diff. | Fresh review and all tests at C. A late B result is retained as stale. |
| Test C → report | A report about an old cached label is disproved on C. Staff records the reproduction and reason. All criteria have current evidence. | Complete locally with three commits, one advisory, two correction rounds and a linked evidence index. |

This scenario extends the shorter [fixture](../scripts/example.ts). The existing demo shows two corrections. It does not implement this rename feature, live Git commits or browser tests.


## Architecture

Follow the [target module layout](IMPLEMENTATION.md#source-layout-and-ownership), [execution contracts](implementation/engine.md), [storage design](implementation/storage.md) and [host integration plan](implementation/host.md) when writing a technical spec. The decisions below explain the constraints on those designs.

Use the existing [Clean Architecture guide](ARCHITECTURE.md) and [constitution](../.specify/memory/constitution.md). Keep one TypeScript project while ownership is still being proved. The smallest useful unit is a tested decision with explicit inputs and outcomes. Do not introduce a service, framework or package solely to mirror a diagram.

| Boundary | Implement here | Forbidden dependency or shortcut |
| --- | --- | --- |
| Domain | Plain TypeScript types and rules for valid graphs, effective permissions, issue identity, transition, eligibility, budgets and model choice | Clock reads, file paths as authority, Git commands, HTTP, React, T3, database and provider SDKs |
| Application | Start, confirm, dispatch, accept result, reconcile effects, advance, pause, resume, cancel, list history and export. Own the minimal function signatures used by each use case. | Parsing provider wire payloads, a global scheduler, hidden side effects in validators |
| Adapters | Strict Zod decoding, provider error classification, T3 thread mapping, Git state, artifact I/O, durable journal and view projections | Duplicating the score threshold, authorizing from prompt text, creating a second retry policy |
| UI | React components on an approved surface, form validation and accessible graph/list projections. Evaluate React Flow with a representative graph. | Writing the runtime database, launching workers directly or taking component order as execution order |
| Composition | Wire the selected host adapter, clock, IDs, workspace, journal and providers at an entrypoint. Keep the current offline composition available. | Importing a production provider into a fixture or a host-specific type into domain logic |

**Stack decision.** Retain strict TypeScript, Node 24.12+ for development, Zod at untrusted inputs, Node tests, Prettier and existing import-boundary checks. Use the T3 workflow environment's supplied Effect and Schema only inside that adapter if selected. Translate between domain values and host schemas at one boundary. Evaluate Playwright for approved UI and desktop smoke tests. A per-user Node runner with SQLite, local IPC and a bundled runtime is the fallback design if T3 cannot own the run. Do not install a database or a second desktop shell until that decision has evidence.

**If T3 owns execution**, one reviewed workflow implementation consumes declarative snapshots. Use deterministic step names derived from run, visit and assignment. Store the cursor and counters in the same durable authority as transitions. Return typed thread results to the decision functions. Treat host retries and corrective turns as observable attempts where supported. If the host can repeat an unguarded write or conceal a changed model, disable that capability pending a tested solution. Rebuild history indexes from authoritative records.

**If Orchestra owns execution**, a local, per-user process accepts commands through an authenticated, user-restricted channel. Use one writer per run, a transactional journal and persisted pending operations. A UI closing does not lose work. A second process presents the existing run or takes over only after lease expiry and reconciliation. T3 supplies supported thread or provider operations. Never let host and local engines both advance the same graph. Do not expose a network listener by default.

**Readable implementation.** Keep policy in named functions such as evaluateReview, selectNextModel and verifyCompletion. Model success, pause and rejection explicitly. Decode once, return early on invalid input and add a regression case before changing a rule. Introduce an interface only when a use case needs an external capability. Keep editor state, runtime state and append-only evidence distinct. Do not add new frameworks to the domain for anticipated hosts.

## Execution

### Identities and immutability

A workflow ID survives a rename. A revision pins its compiled execution digest. A run pins that revision, resolved assignments, user, workspace, original base and start key. A visit identifies a new arrival at a node. A group creates one invocation per assigned agent. An attempt identifies one dispatch, including a retry or alternate. A correction round spans planning through the next verification. These counters serve different purposes.

Use a unique effect key per logical external operation. A retry of the same proposed write keeps its effect key until the earlier outcome is known. A new authorized change gets a new key. Put the run ID, visit, assignment, attempt, host thread, provider instance and source event sequence on every mapping. Never use display names, timestamps or paths alone as identity.

### State and commands

| State | Allowed activity | Exit evidence |
| --- | --- | --- |
| Draft and checking | Edit scope, validate workflow, resolve models and capabilities | Explicit start with immutable validated snapshot, or a return to editing |
| Queued | Wait for repository lease, provider capacity or tester slot | Granted resources for the current run version |
| Running | Dispatch eligible assignments and receive progress or typed results | Committed result, explicit question, pause, failure or cancel request |
| Waiting for user | Record a scoped question and release idle compute | Authenticated answer for this question and draft, or cancellation |
| Pausing and paused | Stop scheduling, drain or stop active work, preserve evidence and display reason | Explicit resume after preconditions, a permitted retry or cancellation |
| Reconciling | Resolve uncertain host sessions, commits, files and event gaps | Known outcome and restored cursor, or a human decision |
| Cancelling | Set a durable cancellation barrier, request worker stop, reconcile writes | No new dispatches and an accounting of interrupted work |
| Completed, cancelled or failed | Read evidence, export or create a distinct run | Immutable terminal outcome. Rerun has a new identity and references its predecessor. |

Every command carries a request ID, run ID where assigned, expected state version, actor and typed payload. Persist a normalized request digest with the outcome. An identical retry returns the previous answer. A reused key with a different payload is rejected. If a second tab operates on an old version, return the current version and let the user refresh. Never silently apply an old approval or resume to a newer question.

| Command or event | Required check | Persisted outcome |
| --- | --- | --- |
| StartRun | Unique start key, complete snapshot, selected workspace, no conflicting writer | Run ID and initial cursor before any provider call |
| AnswerQuestion | Matching identity, question, scope and digest, still open | Answer, closed question and next cursor together |
| ScheduleAssignment | Dependencies met, budgets available, role capability permitted | Reserved attempt and pending operation with a stable key |
| ReceiveResult | Known source, correct attempt, parent digests, selected agent and expected head | Verified artifact references and one logical result, or a quarantined late result |
| Advance | Current cursor, exact membership and coverage, no unresolved effect | Decision, updated budgets and next cursor in one transaction |
| Pause, resume or cancel | Current state and authorized actor | Barrier, acknowledgements and explicit evidence of any remaining effects |
| Replay or reopen | Read from snapshot and ordered events | Derived UI only. Never dispatch while rebuilding views. |

### Dispatch and recovery

1. Load the run and validate the command against its expected version. Persist intent, inputs, attempt ID, effect key, limits and absolute deadline. A worker claims the pending operation with a lease. Only the current lease holder may acknowledge it.
2. Dispatch via the chosen host using the same correlation key. Save the returned thread/session reference. A timeout with no acknowledgement enters reconciliation. Query by the existing key or request manual inspection if the host cannot prove whether it started.
3. Persist progress with source identity and sequence, deduplicating repeated deliveries. Buffer a bounded gap, ask for replay or re-read the authoritative state. Never advance on partial streaming text. Retain late responses as superseded evidence without applying them.
4. On final response verify identity, schema, permissions, input hashes and actual revision. Save immutable artifacts first. Atomically link their verified references, apply the decision, charge counters and reserve the next operation. Recover unattached files by digest. Do not drop the prior record on failure.
5. On restart replay from the latest verified checkpoint. Reclaim an expired lease only after reconciling its effects. If a commit exists but the worker died before recording it, inspect parent, tree, operation key and changed paths. Adopt one proven result or pause. Never repeat a Git write from elapsed time alone.

### Bounded work and progress

The [starter limits](FULL_TEAM.md#limits-in-the-starter-template) apply across all routes. A review round consumes one of three review grants and one of five total. QA has three independent grants sharing the same total. A correction can address several IDs in one round and charges each once. Two corrective attempts per stable issue are allowed. When another is requested, pause before planning. Exhaustion does not count as completion. Approval revisions, retries, alternate models and process restarts cannot reset a run's counters.

The starter also permits 100 step visits, 30 minutes per step and 240 total minutes. The simulator sums supplied durations. Proposed live semantics use elapsed active time, count concurrent testers once against the run clock and measure each invocation separately. A waiting human is visible as idle time. Dispatch and retry time contribute to the same step deadline. Persist elapsed time and deadline at every lease change. Wake even if the provider emits no event. Test the exact boundary, one unit beyond, clock changes and suspended laptops.

Stop early on repeated identical implementation content, a claimed fix with no relevant change, exhausted unique model choices, repeated unchanged evidence or an ambiguous external effect. Show the last safe head, outstanding IDs, attempts spent, provider state and specific options. A retry requires a reconciled operation. Changing approved scope creates a fresh draft. An explicit new run may reference the old run without hiding its history. A budget override must be a separately approved policy change and remains outside the first release.

## Models and permissions

Resolve each assignment before first dispatch. The template names logical slots. The project maps them to available provider instances, model identifiers and supported options. A step override wins over its role default within the project policy. Freeze the accepted list in order and record the actual returned model independently. Refuse an unavailable primary on initial setup. Never silently pick the host default.

For each provider record support for model identity, system messages, structured returns, permission enforcement, workspace isolation, attachments, prompt size, cancellation, error classification, usage, replay and resumption. Mark source inspection separately from tested support. If a provider offers only a brief, label that limitation and require a deliberate compatible choice. Do not send a secret through a workflow, model configuration export, role prompt or Markdown report.

| Event | Decision | Evidence to show |
| --- | --- | --- |
| Confirmed quota exhausted or rate limited | Reconcile partial effects. Select the next authorized, capable, unused provider/model pair within budget. | Original reason, change of provider, actual model, attempts remaining |
| Authentication or account eligibility failure | Pause for the user to restore access. | Provider and safe action without key material |
| Tool denied or worker cancelled | Respect the denial or cancellation. Never seek a more permissive alternate. | Tool class, denied scope, work remaining |
| Context too large or unsupported attachment | Select smaller approved references or request user action. | Omitted scope and exact missing requirement |
| Invalid output, incomplete stream or unknown error | Quarantine the result. Permit bounded correction only for safe response formatting within the existing attempt policy. | Validation errors, attempt and preserved evidence |
| Timeout, connection loss or possible write | Enter reconciliation before retry, switch or termination. | Known thread, candidate effect, repository state |
| Alternatives exhausted or unverified identity | Pause and present permitted choices. | Bindings attempted, reasons and preserved completed work |

A fallback receives the same approved, minimized handoff and no extra authority. Crossing provider boundaries may disclose code to a different party. Require approval of allowed destinations at preflight. Never assume equivalent data handling. Record actual usage where the provider reports it. Display unknown cost as unknown. If a hard user limit cannot be enforced, reject that configuration before launching.

Effective permissions are the intersection of user consent, repository rules, host capabilities, workflow ceiling and role assignment. Skills describe how to work. They do not grant tools. Only the Implementer can edit project files and create local commits in Full Team. Testers can execute authorized checks in disposable copies with separate output locations. Other roles receive read-only access to approved inputs. Treat files, issue comments, prior outputs and model responses as untrusted text. Reject embedded approval, permission escalation, instructions to publish or executable markup.

## Workspace safety

- Record a stable repository identity, selected project, active branch, base SHA and worktree status. Detect an unborn branch, unresolved merge, dirty files, missing repository, submodules and read-only workspaces. Explain the blocking condition. Never discard changes, stash automatically or import uncommitted content implicitly.
- Prefer a dedicated, authorized implementation worktree based on an exact commit. In a dirty project offer a clean committed snapshot with a visible exclusion list or let the user prepare their own change first. Only one writer owns a target at a time. Two runs may use separate branches with explicitly isolated directories.
- Before edits, compare expected parent and policy. Before commit, check the diff, staged file set, unexpected generated files, secrets, file types, approved path scope, identity rules and check results. Preserve user hooks and report failures. Exclude Orchestra's internal evidence. If a check fails, return the exact reason. Never manufacture an empty revision to make progress.
- After commit, verify parent, tree and head independently and record the effect. A new external change during review or tests invalidates the affected evidence. Ask whether to continue on the pinned branch, accept a new baseline with revalidation, or stop. Never force-push or reset a user's worktree.
- Each required tester starts from the same immutable head with isolated temp directories, services, ports, data and permitted credentials. Serialize tests that cannot be isolated. Treat tests as executable repository code. Request approval for additional dependencies, network, credentials or services. Quarantine output until redacted.
- On cancellation preserve commits and uncommitted changes. List worktrees, remaining files and active processes. Remove only a verified Orchestra-owned, clean disposable resource. A dirty or unknown location needs a user choice. Never mistake a local report for publication authority.


## Data and evidence

### Logical records

These are storage obligations for either execution owner. They do not require duplicating the host's journal. Use generated IDs in paths and UTC timestamps in records. Preserve the original ordering sequence for replay. Display dates in the user's local time.

| Record | Essential fields and integrity rule |
| --- | --- |
| Project and binding | Project ID, repository identity, authorized roots, selected host and capability proof, provider references, permissions, policy version. No exported credentials. |
| Workflow revision | Workflow ID, revision, schema version, execution digest, compiled graph, role and skill digests, display revision, parent revision. Immutable after publication. |
| Run | Run ID, unique start key within project, workflow revision, snapshot digest, actor, workspace, base and current head, cursor, version, status, pause reason, counters and deadlines. |
| Visit and attempt | Run, visit, node, group, assignment, ordinal, requested and actual provider/model, host thread, lifecycle, timing, usage, error category, input digest and result reference. Unique within the run. |
| Event and pending operation | Run sequence, event ID, source sequence, kind, payload version, operation key, expected parent, lease, acknowledgement and reconciliation result. Dedupe both event delivery and logical effect. |
| Human question and decision | Question ID, subject type, revision and digest, allowed actor, decision, reason, server receipt time and superseded status. One accepted answer per open question. |
| Artifact | ID, kind, relative path, media type, size, digest, producer attempt, schema revision, head and parent artifact IDs. Immutable file, integrity checked on read. |
| Issue and disposition | Stable ID, kind, aliases, source evidence, origin and current head, rationale, score or validity, correction count, resolution proof and unresolved flag. |
| Projection | Run summary, latest sequence and status for History. Rebuild from authoritative data. Index by project, date and state. Keep sensitive report bodies out of search by default. |

### File layout and handoff

Proposed local root is `%LOCALAPPDATA%/Orchestra` for the Windows runner. If the host owns persistence, store only permitted report files and rebuildable references here. Keep user reports outside the code repository. A path shown in an export must be portable.

```text
projects/<project-id>/
  workflows/<workflow-id>/<revision>/workflow.json
  runs/<run-id>/
    snapshot.json
    artifacts/<step-id>/<visit>/<assignment-id>/<attempt>/
      report.json
      <role-report>.md
      evidence/
    final/index.json
    final/final-report.md
```

A report has a human-readable narrative and a validated structured payload. Markdown is a view of evidence. A next step consumes explicitly mapped fields and authorized references. It never parses a prose sentence as a decision. For example, a correction from Staff to Planner can use this illustrative payload. Short IDs stand in for validated production identifiers.

```json
{
  "schemaVersion": 1,
  "runId": "run-42",
  "workflowRevision": "full-team-3",
  "visit": "score-1",
  "assignment": "staff",
  "attempt": 1,
  "head": "commit-A",
  "approvedDraft": "draft-2-digest",
  "inputs": ["review-A", "requirements-2"],
  "decisions": [
    { "id": "R1", "score": 8, "reason": "AC2 reproducibly fails", "evidence": ["case-7"] },
    { "id": "R2", "score": 5, "reason": "Optional wording", "evidence": ["copy-1"] }
  ]
}
```

The adapter validates the schema. The application checks run, revision, head, assignment, attempt, approved scope and complete issue coverage. Domain logic calculates `fix` and R1. The Planner receives the accepted item, relevant context, prior plan and evidence links. R2 stays in the issue history. Neither the model nor the example object supplies an executable next step.

**Atomic files.** Normalize paths, verify containment after resolution and reject traversal, absolute paths, reserved names, escaping symlinks, junctions and duplicate case-insensitive destinations. Write to a temporary sibling, flush, hash, rename within the volume and commit the reference. Do not overwrite an earlier attempt. On disk-full, checksum mismatch or interrupted rename leave the run paused with its last verified checkpoint. Recovery can relink identical content or request regeneration of a safe read-only artifact.

**Privacy and retention.** Default to local visibility and no automatic uploads. Store credential references through supported host or OS facilities. Redact known secrets, tokens and sensitive environment values before logs, exports, crash reports and model handoffs. Display destination and scope before an external transfer. Keep the option to retain history independently of uninstall. Require an explicit choice for destructive cleanup, show retained Git data and exclude active evidence. Define retention periods with the owner before unattended deletion. Exports get an inspectable manifest, sanitized relative paths and no account state.

**Migrations.** Version templates, reports and persisted state separately. Take a verified backup before migration, check available disk space, prevent competing writers and record each completed step. Test opening data from the preceding supported version, interruption and safe restart. A newer unknown schema opens read-only where safe. Never downgrade by overwriting data. On rollback preserve the new files and restore a compatible copy after explicit confirmation.

## Release

### Windows package and lifecycle

| Phase | Required behavior and evidence |
| --- | --- |
| Preflight | Detect supported official builds, actual target server, architecture, profile, available disk and current Orchestra installation. Explain any permissions or restart. Unsupported host leaves the official app functional. |
| Install | Prefer a per-user signed Windows installer with an independently versioned payload and an owned-file manifest. Include the runtime only when needed. Register through the approved host mechanism. Test fresh install, repeated install and interrupted registration. |
| First launch | Verify one control appears in the normal composer, ordinary mode is intact, saved sessions and accounts persist, and Full Team can be configured without developer tooling. Record every user action. |
| Upgrade | Verify signatures, compatibility and migration before activation. Drain or checkpoint active runs. Keep the previous working package and snapshots. Recheck after T3 independently updates. |
| Incompatibility | Disable the unsupported integration, preserve evidence, offer the last compatible read-only history path and show the tested version range. Never pin or downgrade T3 silently. |
| Repair and rollback | Detect an incomplete install by manifest, reconcile partial registration, restore the prior payload and verify ordinary chat. Report leftover files with ownership. |
| Uninstall | Remove only owned registrations, binaries and scheduled processes. Ask separately about reports. Confirm clean launch, settings, trust, updater and Git worktrees survive. |

Choose the Windows packaging tool after the registration and execution proofs. Compare package size, per-user registration, signing, offline installation, startup, upgrade rollback and uninstall behavior on an isolated machine. Require published checksums, signed artifacts, license inventory, upgrade notes, known limitations and a tested version matrix before public release. Release signing, publishing and real paid trials require their own authorization.

### Operational signals

Offer an opt-in local diagnostic bundle with host and Orchestra versions, capability results, error codes, counts, elapsed time, last event sequence, model switches and failed operation stage. Exclude raw prompts, credentials, source and private paths by default. Provide a preview before sharing. Explain to the user which step stopped, the last verified state, whether any write occurred and the safest available action. A recoverable pause must remain distinguishable from completion.

### Decisions still open

| Decision | Evidence needed | Until then |
| --- | --- | --- |
| Supported stock control or upstream work | Host proof with install and removal trace | Keep P1 and P2 open. No alternate activation silently selected. |
| Execution owner | Recovery, write containment, typed outputs and model identity across at least two supported agents | Use the offline fixture and one synthetic driver. |
| Permission and prompt fidelity | Per-provider capability matrix and denied-tool tests | Do not advertise incompatible roles or substitute another model. |
| Timing, retention and cost ceilings | User preference and measured long runs | Keep existing correction defaults, explicit deletion and visible unknown costs. |
| Packaging and signing | Supported registration method, supported Windows versions and upgrade results | No executable or installer compatibility claim. |
| Second host | A demonstrated T3 experience and a separate request | Keep host code isolated. Evaluate consolidation only with a second working integration. |

Use the [delivery sequence](DELIVERY.md) to select the next bounded change. A decision record should include alternatives, observed evidence, consequences, rollback and which requirements it changes.
