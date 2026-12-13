# T3 integration, presentation and Windows lifecycle

[Blueprint](../IMPLEMENTATION.md) · [Engine](engine.md) · [Storage](storage.md) · [Build order](build.md)

## Boundary to prove first

Read [the versioned evidence](../FULL_PLAN.md#host-proof) and [001 tasks](../../specs/001-t3-integration/tasks.md). Select the installed desktop, the connected server and a single matching release tag. Keep three independent capability records for composer registration, durable execution and provider behavior. A valid result in one record cannot change another record.

The first adapter test uses a fake host with two agents, a scoped question, a denied tool, out-of-order progress and a simulated interrupted write. Replay each case against a disposable host only when authorized. Before adding production UI, require an observed activation, ordinary chat comparison, update and uninstall. Preserve the existing app if the contribution point is absent.

A host adapter translates model and thread identity, typed outputs and recovery signals into the common application contract. It cannot decide which findings pass. The UI renders projected state and sends user commands. The installer owns only Orchestra registration and payloads. The unsupported path must stop at a capability result without altering T3.

## Host adapter design

Treat the [v0.1.15 workflow authoring contract](https://github.com/pingdotgg/t3code/blob/v0.1.15/skills/t3-workflows/SKILL.md) as a candidate. Check the connected server and its tag again for each pilot. The names on the left below describe **Orchestra** responsibilities. A row can fail the experiment even if a similar T3 feature exists.

| Proposed file under `src/adapters/t3/` | Translation to test | Reject or pause when |
| --- | --- | --- |
| `probe.ts` | Return desktop and server builds, enabled features, project identity, registration evidence, model catalogue and supported operations. Attach evidence and observation date to each capability. | Unknown builds, offline server, disabled feature or missing grants. Use an explicit unknown state. |
| `models.ts` | Bind an instance and model pair to the host's `model` selection. Encode options as supported ID/value entries. Read back actual identity from trusted metadata. | A label matches but instance differs, a required option would be dropped, or a binding is no longer permitted. |
| `workflow.ts` | Evaluate one selected, versioned definition in the advertised environment. Its injected T3, Effect, Schema and Option values belong in this adapter. Give durable steps deterministic names. | The runtime cannot load the logic without unsupported imports, dynamic evaluation or executing user template code. |
| `assignment.ts` | Translate a pinned assignment to `agent.try` with its brief, output schema, instance/model, allowed workspace and execution mode. Persist the returned thread reference when available. | Effective tools, system prompt, workspace restriction or required reporting cannot be verified. |
| `questions.ts` | Bind a stable question to `ask`. Decode the optional choice and reason. Check actor, project, open question, revision and digest through the answer use case. | A missing response, an unauthenticated choice, an agent reply or an answer to another draft cannot authorize a run. |
| `journal.ts` | Exercise `store.entry` and `store.transaction` against the same receipt, compare-and-set and crash tests as [local storage](storage.md). | Two writers can both win, an intent can disappear, or retry cannot distinguish an accepted effect from unsent work. |
| `events.ts` | Translate trusted thread, turn, progress, failure and completion evidence into typed records for `receive.ts`. | An unknown, superseded or detached source can affect the active visit. Quarantine ambiguous records for inspection. |
| `surface.ts` | Bind the action, view lifecycle, disposal and current project through a documented contribution mechanism if proved. | Registration needs bundle edits, selectors, code injection, frontend substitution or an undocumented private endpoint. |

### Minimum experiment

1. Create an evidence record for a disposable project P, user U, normal thread T and clean commit H. Save ordinary chat behavior, selected model and draft as the control. Use synthetic data. Record any extra setup such as enabling Labs independently.
2. Try to register **Orchestra** once beside the existing input/model controls. Restart and reopen T, then create a new thread. Switch projects. Count actions and mounted listeners. Disable and uninstall. Check shortcuts, attachments, draft, provider state and host updates against the control. Record absent registration as a failed experiment. A working workflow in a library is only execution evidence.
3. Run a read-only two-role fixture. Use a project for a new child or a compatible existing thread for continuation. Keep parent T as the place to follow the overall run. Request different model pairs and verify the actual returned identities. Force a new child on a model change. Do not mutate the ordinary chat selection to emulate routing.
4. Deliver a human choice twice, with a stale revision in a second tab. Restart between acceptance and dispatch. Confirm one actor-bound receipt, one durable intent, and one logical plan. Repeat with no response and an untrusted actor. Retain the workflow ID, step key and sanitized trace for each case.
5. Introduce one malformed result, a denied operation, an unavailable provider and an interruption during a simulated write. Count physical requests, corrections and external effects. Test cancellation while an operation is in flight. If evidence cannot establish exactly which changes happened, record a reconciliation pause and disable that writable path.
6. Decide the [owner and surface independently](../IMPLEMENTATION.md#execution-owner-decision-table). Save each scenario with prerequisites, exact versions, expected and observed results, redacted evidence, cleanup and a retest trigger. Record any missing supported API as a specific request to upstream. Do not invent a successful adapter to unblock release.

### Agent dispatch and retries

Use small application-owned values at the boundary. This is a proposed local interface, independent of any particular host SDK. The assignment resolver supplies projected input artifacts and a preflight result. No UI-supplied prompt text can confer a tool grant.

```ts
type Binding = { instanceId: string; model: string }
type Assignment = {
  operationKey: string
  attemptId: string
  projectId: string
  binding: Binding
  promptDigest: string
  inputDigests: readonly string[]
  grantId: string
  workspaceId: string
  reportKind: string
}
type Observation =
  | { kind: "accepted"; externalId: string }
  | { kind: "result"; externalId: string; actual: Binding; raw: unknown }
  | { kind: "rejected"; reason: "capacity" | "denied" | "cancelled" | "invalid" }
  | { kind: "uncertain"; reference?: string }
type Dispatch = (assignment: Assignment) => Promise<Observation>
```

- Resolve the trusted grant, verified input bytes, schema and named workspace from IDs **after claiming**. Check for a cancellation barrier again before sending. A failed preflight never sends. An exception after sending defaults to uncertain. Only use rejected when the adapter has proof of no outstanding effect.
- Compose a human-readable brief from the approved request, step objective, input references, permitted context and report requirements. Use a separately supported system channel for the role prompt. A brief alone fails the system-prompt requirement. Resolve skill content from the pinned revision, with tools confined by actual execution policy.
- The host's `interactionMode` expresses plan/default behavior. A `runtimeMode` is a coarse permission choice. Verify the actual allowed tools with a denied operation. Never elevate a role to compensate for missing fine-grained permissions. Use a worktree anchored to a verified ref and compare its HEAD to the expected commit before authorizing changes.
- Derive durable step names from the persisted run, visit, assignment, attempt and purpose. A replay uses the same name. A new attempt receives a distinct ID. Keep the effect key stable for the same intended write. Never use a clock value or mutable label for identity.
- Measure host retries, structured-output correction and cancellation behavior. Charge observed calls to the same attempt ledger before allowing another candidate. A typed result can still fail referential checks. The host may repeat work internally. Permit a writable route only with an independently enforced idempotent write boundary or proven equivalent protection.
- Only a verified capacity refusal with no uncertain effects can request the next authorized pair. Record old binding, reason, new binding and nested thread. Preserve the approved scope and original input digests. Denial, missing actual identity, dropped connection and unknown post-write state each require their own resolution.
- With a host owner, place the decision and next intent in a proven transaction. Dispatch outside it. Reopen a pending step by stable identity. Use the host's Effect error channels for typed errors and finalizers for subscriptions. Never run a second JavaScript retry loop around a durable host action. If injected globals cannot use the compiled decision code, prove a reproducible trusted bundle with identical fixture outputs or reject that route.

## Messages between views and the execution owner

Use one application client with command, snapshot, subscribe and artifact-read operations. Tests inject direct functions. A supported host transport should carry these operations when available. Only the local-owner option needs an extra process boundary. Do not open an HTTP listener or assume the stock frontend can access a Windows pipe.

**Local transport proposal.** Require a supported bridge in the host before selecting this option. One per-user process owns the store. The bridge connects to a local-only named pipe protected by the current user's access control and a verified launch/session binding. Scope access to the authenticated actor and allowed project. A pipe name, project ID or client-supplied user string cannot prove authority. Reject remote connections and unverified peers. If the bridge cannot prove the identity needed by the action, disable it.

1. Negotiate a common protocol major and feature set before loading any project data. The first version uses length-prefixed UTF-8 JSON, four unsigned little-endian length bytes, proposed maximum 1 MiB per message. Reject oversized frames before allocation. Decode partial frames, multiple frames per read, invalid UTF-8, truncated JSON and unknown fields in transport tests. Transfer large reports through bounded reads by artifact ID.
2. Validate a typed envelope and then the operation's strict schema. Restrict lengths, safe integers, revision digests and enums. Derive actor and session context from the trusted bridge. Resolve project membership on every operation, including subscriptions and report reads. Revoke streams on project change.
3. A command carries an immutable request ID. The server scopes its receipt to trusted identity and hashes the normalized command. A disconnected sender retries the same payload with the same ID after checking its receipt. Changed intent requires a new ID. A read request can be retried without a command receipt.
4. Return a committed version and high-water sequence with success. Never treat transport delivery as business acceptance. On conflict show current state and let the user decide. Retain pending input locally until the requested result is confirmed or explicitly discarded.

Example command for the [approval fixture](engine.md#first-vertical-slice--approve-a-specific-draft) after displaying the current draft. The digest is illustrative.

```json
{
  "protocol": 1,
  "type": "answer",
  "payload": {
    "requestId": "request-77",
    "runId": "run-21",
    "expectedVersion": 8,
    "questionId": "question-2",
    "draftDigest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "choice": "approve"
  }
}
```

| Client operation | Server work | Visible response |
| --- | --- | --- |
| Start | Verify the saved revision, project, thread, permissions, input and budget. Reserve once. | Run reference or a list of unmet conditions. Never submit the same text to normal chat on failure. |
| Answer | Use the actor-bound decision transaction. | Accepted, stale, incomplete, denied or conflicting key. Refresh all copies of the question from committed state. |
| Pause, resume or cancel | Recheck owner and expected version. Record the barrier before notifying workers. | Distinguish requested from effective. While cancelling, show unsettled actions and prevent a duplicate start. |
| Snapshot and subscribe | Return a project-scoped view through sequence S. Replay committed records after S, then stream changes. | Connected, catching up, disconnected or access lost. A stale cursor can request a fresh snapshot. |
| Read artifact | Verify project, run, artifact membership, path containment and digest. | Render safe Markdown with raw HTML disabled, or show missing, changed or unavailable evidence. Never launch commands from a link. |
| Publish revision | Compare expected parent to current revision. Revalidate the graph and referenced content in the application. | Immutable revision ID, field errors, or a conflict with compare and copy actions. |

**Reconnect algorithm.** Maintain a last contiguous sequence per run. Ignore duplicate messages, reject conflicting payloads for the same sequence, and stop applying later events on a gap. Read the missing range from the owner. If a range has expired, replace the full snapshot and resume from its high-water mark. Use a buffered subscription plus replay or a transactional read cursor so an event between snapshot and subscribe cannot disappear. Bound the buffer and resnapshot on overflow. Apply all changes for one committed version together. An ephemeral progress update cannot close a question, change a model binding or complete an operation.

## React surface and state ownership

Proposed component paths are relative to `src/presentation/`. Create a host-compatible UI entry only after W01. Mount a fixture harness first. Use a single run subscription per project/run, shared by all views. Keep host composer input and provider settings under host control. Components render data and invoke the application client. They cannot import the scheduler or modify run state.

| Component | Inputs and local state | Behavior to verify |
| --- | --- | --- |
| `composer/OrchestraAction.tsx` | Host project, thread, grant summary, capabilities, mode and selected revision | One clear pressed state beside model controls. Disabled with an explanation if the capability disappears. Keyboard and pointer operate the same action. |
| `composer/FlowPicker.tsx` | Saved workflows, search text and active option | Offer Full Team, recent workflows and Create workflow. Show revision, roles and unresolved model selections. Escape restores focus and keeps the draft. |
| `composer/StartReview.tsx` | Pinned revision, request, role bindings, workspace, costs when available, permissions and warnings | Show exactly what will run. Block while bindings, consent or worktree checks are unresolved. One pending request per send. |
| `run/ChatActivity.tsx` | Active assignments and committed handoffs | Show the specialist's name, attempt and verified model, a concise result and links. Let the user expand evidence without forcing scroll. |
| `run/QuestionCard.tsx` | Question ID, digest, draft delta, unresolved items, pending request and feedback | Highlight changed criteria. Preserve feedback on conflict. If another tab answered, announce the result and disable the old form. |
| `run/WorkflowView.tsx` | Pinned nodes, visit list, test groups, budgets and allowed commands | Select by visit ID. Expose each pass, active testers, blocked joins and exact reason for a return to planning. Offer an equivalent ordered list. |
| `run/HistoryView.tsx` | Project-scoped cursor, text, team, dates and status | Sort by last update and run ID. Restore filters and scroll on Back. Separate resume, retry assignment, rerun snapshot and use latest. |
| `run/ReportView.tsx` | Verified artifact reference and permission to read | Show producing role, head, inputs and digest. Handle revoked access or deliberate removal without fabricating a replacement. |

### Composer interaction

1. In **Off**, pass through ordinary chat and shortcuts unchanged. No Orchestra action observes or queues a normal message. An opt-in selection belongs to the current project and thread. Reject a stale selection after switching context.
2. In **Choosing**, display the saved library. Create opens the editor with the current thread as the return destination. Dismissal restores the prior selection, focus, attachment list and text. Duplicate the bundled Full Team before edits.
3. In **Ready**, show the saved name, revision and a change action. Preflight again on Send. Ordinary Enter, IME composition and multiline controls must respect host behavior. Require one supported interception point that either passes the message to T3 or claims it for Orchestra. If the host cannot offer exclusive submission, record a blocker.
4. In **Starting**, hold a pending request with its original payload and attachment references. Disable repeated submissions. Restore input after explicit rejection. On disconnect look up the receipt before offering retry. Clear exactly the submitted draft only on acceptance. Preserve edits made since submission.
5. In **Running**, follow progress in Chat and Workflow. A pending question can be answered on either surface. Disable a stopped or stale action everywhere. Turning Orchestra off changes subsequent composition. It never implicitly cancels a run. Use an explicit stop command for cancellation.
6. On **completion**, show the changed revision, passed and advisory checks, known limitations and final report. Preserve the user's normal selector. A renewed request creates a linked run, with new grants and an explicit choice of baseline.

**Worked stream.** Both views open at sequence 40 with Functional and Regression active on H2. Sequence 42 arrives before 41. Hold 42 and fetch the missing records. Sequence 41 records a verified Functional fallback. Sequence 42 accepts Regression's report. The old Functional result then arrives. Record it as late evidence without closing the current Functional assignment. Workflow still shows one active tester. Chat shows the verified fallback badge alongside the reason. Only when its report commits can the join advance. Reopening at the final sequence must reconstruct exactly that outcome without resending work.

### Designer and library

Use `designer/EditorPage.tsx` to load a revision into a draft. `designer/reducer.ts` owns edits, undo and redo. `GraphCanvas.tsx` converts stable IDs and ports to React Flow nodes and edges. `StepList.tsx` dispatches the same actions from buttons and keyboard. `Inspector.tsx` edits the selected node. `Problems.tsx` lists diagnostics grouped by stable path and focuses the affected control. Execution state never lives in React Flow nodes.

| Operation | Draft changes | Save and validation rules |
| --- | --- | --- |
| Add agent | Pick a role template or create a named role, output contract, system prompt, permitted skills and tools. | Give the role and step distinct machine IDs. Render scope and required inputs. Blank prompts and unauthorized tools block publication. |
| Assign candidate | Choose provider instance, model, supported options and ordered alternatives. | Preview inherited settings and per-step override. Reject duplicate pairs and invalid capabilities. Never export credentials. |
| Connect steps | Choose an output, target input and named condition. Show the report fields that will be carried forward. | Type-check each mapping. No executable expressions. An unmatched outcome needs an explicit pause or rejection path. |
| Repeat | Choose the return target, counter, upper bound, stop reason and exit edge. | Prove each traversal consumes a bounded budget. A loop that bypasses its counter is invalid even if the canvas looks linear. |
| Parallel tests | Freeze each required tester with a unique assignment slot and join. | Reject duplicate members, an empty required group and multiple writes to a shared workspace. Show the exact waiting condition. |
| Move, rename or remove | Update display data, selection and references by ID. Confirm removal of connections. | Coordinate changes alone preserve execution digest. Undo restores original IDs, ports and edges. |
| Preview and publish | Run the same compiler as the server against synthetic results. Compare with the parent. | A draft can be incomplete. Publication requires valid content and a matching parent revision. Existing runs retain pinned bytes. |

Use distinct saved, dirty, validating, saving, conflicted and error states. Keep the last saved revision and local edit generation separate. A response for edit generation 7 cannot mark edits from generation 8 clean. Persist an authorized recovery draft per project, user and workflow, separately from published history. On reload offer restore or discard. Warn before navigation that would lose local changes. On a stale parent, present a field-level comparison and allow copy or deliberate reapplication. Import as an untrusted draft and rebind project grants. Archive instead of deleting referenced revisions.

**UI verification.** In a fixture use Playwright roles and accessible names. Verify toggle and picker, keyboard-only graph editing, a failed save, Back, refresh, cross-tab answers, a lost start acknowledgement, history after archive and an out-of-order tester stream. Test 200% text size, narrow windows, long model labels, focus restoration, reduced motion and non-color status text. In the approved T3 profile repeat the ordinary chat control and native placement cases. Keep fixture and host evidence separate.

## Windows package and rollback

The proposed distribution is a per-user signed `OrchestraSetup.exe` with a versioned payload. Choose a packaging tool only after a supported registration mechanism and required runtime are known. Separate the installer from workflow execution. The release manifest must identify version, architecture, package hashes, supported host combinations, protocol and storage versions, registration identity and all owned paths. Keep user data outside replaceable version directories.

| Phase | Persist before continuing | Recovery if interrupted |
| --- | --- | --- |
| Detect | Record user, verified host pairing, previous version, registration state and available disk. Check active operations. | Unsupported pairing stops safely. Do not modify host settings or start an update during an unresolved write. |
| Stage | Verify signature and hashes. Extract to a fresh owned version folder. Exercise a read-only self-test. | Remove only verified staging contents. Keep the previous version active. |
| Prepare | Quiesce owned workers and obtain the lifecycle lock. Snapshot the store and verify restoration. | Leave the previous version available. Never terminate unrelated T3 sessions. |
| Activate | Apply compatible migrations, register the verified contribution once, then atomically select the new payload. Record each completed step. | Reconcile actual registration and manifest before retry. Restore the prior selection and data only if no new writes would be lost. |
| Verify | Check launch, one action, normal chat, history, runner health and profile preservation. | Disable the failed contribution, record diagnostics and reopen safely. If data has advanced, preserve it for forward repair. |
| Remove | Stop owned workers, unregister by owned identity, delete only matching payloads, and offer a separate data choice. | Repeated uninstall completes remaining owned steps. Leave unknown files, worktrees, reports and other apps untouched. |

An independent T3 update invalidates affected capability evidence. Re-probe at connection and before a new dispatch. Incompatible changes suspend new work. Reconcile an in-flight writer before resumption. The installer cannot replace T3, pin its release channel, change the frontend or require users to patch their installation. A working installer that lacks the stock action fails the release test.
