# Execution contracts and worked decisions

[Blueprint](../IMPLEMENTATION.md) · [Storage](storage.md) · [Host](host.md) · [Build order](build.md)

## First vertical slice · Approve a specific draft

Target W02 and the idempotent part of W04. A trusted user can approve or revise the currently displayed requirements exactly once. Approval reserves one planning operation. A stale tab, a pasted report and a replay cannot schedule a second plan.

The following self-contained TypeScript fixture is the reference behavior. In production split the decision into `src/domain/approval.ts` and the transaction boundary into `src/application/answer.ts`. No database, provider or UI belongs in the pure function. The session adapter authenticates the context. The client cannot send an actor ID. The application derives the request digest from the validated payload, project and actor.

```ts
export type Context = { projectId: string; actorId: string }
export type Answer = {
  requestId: string
  runId: string
  expectedVersion: number
  questionId: string
  draftDigest: string
  choice: "approve" | "revise"
  feedback?: string
}
export type Question = {
  id: string
  projectId: string
  runId: string
  ownerId: string
  version: number
  digest: string
  open: boolean
  unresolved: number
}
export type Reply =
  | { ok: false; reason: "denied" | "stale" | "incomplete" | "key-conflict" }
  | { ok: true; next: "plan" | "interview"; operationKey: string }

export function decideAnswer(ctx: Context, q: Question, a: Answer): Reply {
  if (ctx.projectId !== q.projectId || ctx.actorId !== q.ownerId)
    return { ok: false, reason: "denied" }
  if (!q.open || q.runId !== a.runId || q.id !== a.questionId ||
      q.version !== a.expectedVersion || q.digest !== a.draftDigest)
    return { ok: false, reason: "stale" }
  if (a.choice === "approve" && q.unresolved > 0)
    return { ok: false, reason: "incomplete" }
  if (a.choice === "revise" && !a.feedback?.trim())
    return { ok: false, reason: "incomplete" }
  const next = a.choice === "approve" ? "plan" : "interview"
  return { ok: true, next, operationKey: [q.runId, q.id, next].join("/") }
}

type Receipt = { digest: string; reply: Reply }
export type AnswerTransaction = {
  receipt(ctx: Context, requestId: string): Receipt | undefined
  question(project: string, run: string): Question | undefined
  accept(ctx: Context, request: Answer, digest: string, reply: Extract<Reply, {ok: true}>): void
}

export function answer(tx: AnswerTransaction, ctx: Context, a: Answer, digest: string): Reply {
  const prior = tx.receipt(ctx, a.requestId)
  if (prior) return prior.digest === digest ? prior.reply : { ok: false, reason: "key-conflict" }
  const question = tx.question(ctx.projectId, a.runId)
  if (!question) return { ok: false, reason: "denied" }
  const reply = decideAnswer(ctx, question, a)
  if (reply.ok) tx.accept(ctx, a, digest, reply)
  return reply
}
```

Run `answer` inside one owner transaction. The fake and real implementations of `accept` must atomically compare the current version, close exactly one open question, append the actor's decision with feedback and digest, update the approved scope or discard it on revision, insert one operation, and save the reply receipt. Reject a zero-row update by rolling back. Authorization to enter the project is checked before returning a stored answer. Generate opaque path-safe IDs with no slashes. Reject unknown choices in the strict decoder. Never use a fallback branch for unvalidated input.

**Minimum fixture.** Use project P, actor U, run R, question Q2, version 7, digest D2, zero unresolved blockers, open true. A reply carrying D1 fails stale. Actor V fails denied. A valid request K with D2 commits `R/Q2/plan` and advances to version 8. Deliver K again against the closed question. Its original receipt succeeds, with one operation in total. Change the choice under K and expect key-conflict. A different key from an old tab fails stale. A revise request with feedback on a fresh fixture queues `R/Q2/interview` and leaves approval empty. An invalid request cannot consume a question or a correction allowance.

## Versioned inputs and outputs

The transport adds a version, correlation ID and a strict payload. Decode at every trust boundary. IDs are opaque and scoped to a project. Hash canonical UTF-8 data with SHA-256 using one versioned serializer. Sort object keys, preserve array order, reject nonfinite numbers, unknown fields and duplicate logical identifiers. Hash the bytes of saved files without normalizing them after publication. Store digests as algorithm plus hex in real records. Fixture examples use abbreviations.

| Input | Required payload | What the server derives |
| --- | --- | --- |
| Start | Request ID, project, workflow ID and revision, draft input, attachment references, expected workspace head and consent reference | Actor, capability proof, effective permissions, resolved model plan, start digest, run ID, owner and first visit |
| Answer | The Answer fields above. On revise require feedback. | Open subject and authorized actor from current state |
| Pause, resume or cancel | Run, request ID, expected version, optional explanation | Legal transition, stop barrier, pending acknowledgements and next safe operation |
| Retry | Run, request ID, version, failed attempt and selected approved recovery option | Reconciled effect state, remaining budget, next attempt number and applicable binding |
| Report received | Provider session, source event ID and ordinal, terminal payload, reported model, evidence references | Run, assignment, visit, expected commit and actor from the persisted dispatch mapping |
| Save workflow | Draft ID, expected library revision, author document, display metadata and referenced asset hashes | Validated execution digest, frozen revision, capability diagnostics and optional migration |
| Read or subscribe | Project, run or history filter, after-sequence cursor, page size | Authorized projection, next cursor or explicit snapshot refresh |

**Errors.** Use a discriminated result with a stable code, safe message, retry option and identifiers relevant to recovery. Distinguish invalid-input, permission-denied, stale-version, request-conflict, unsupported-capability, capacity-exhausted, evidence-mismatch, uncertain-write, budget-exhausted, storage-failure and cancelled. A rejected client command has no state change. A failed provider attempt is recorded. A pause persists the reason and available actions. An unhandled programmer error aborts the transaction. Never echo provider bodies or secrets into a toast.

## Compile the workflow

1. Read [workflow.json](../../templates/full-team/workflow.json) and role assets for authoring, or the [compiled v1 JSON](../../templates/full-team.json) for distribution. Always pass v1 through [parseTeam](../../src/adapters/team-schema.ts). Do not let custom templates select v1 while changing its required route or threshold.
2. For v2 separate template schema version, immutable revision ID and execution digest. A role defines `id, name, purpose, promptRef, skillRefs, permissionCeiling, defaultBinding, outputContract`. A node binds unique assignments to a role with optional prompt, binding and time overrides. A role can appear twice without sharing thread state. An assignment has one unambiguous report contract.
3. Resolve all references into tables by ID. Reject duplicates before turning arrays into maps. Reject ambiguous file casing and unresolved asset hashes. Freeze the exact ordered prompt and skill bytes, report schemas, allowed outcomes, required assignments and candidate bindings in the run snapshot. Exclude canvas geometry from its execution digest.
4. For each agent node validate each required input against a specific upstream output type, cardinality and scope. An optional output cannot satisfy a required input without an explicit branch. Ensure the producer dominates the consumer on every path, or use a join with all producers. For loops, explicitly select current visit, previous accepted visit or immutable base. Reject accidental reuse of an old head.
5. Restrict branch expressions to typed field references, constants and allowlisted comparisons. Each outcome has exactly one target. Reject overlapping numeric ranges, missing outcomes and incompatible operand types. No script evaluation, arbitrary expressions, interpolated executable paths or prompt-driven routing.
6. Validate reachability, terminal reachability, parallel membership, one matching join per split and writer exclusivity. Remove declared repeat edges and check the remaining graph is acyclic. Require a positive bound and an exhaustion state for every repeat. Enforce the global step cap independently. Check all successful paths for required approval and evidence. A writer on one path must not make another unapproved path eligible.
7. Compile a deterministic plan with sorted ID maps and ordered fallback lists. Preserve source pointers for inspector errors. Running and historical plans reference immutable revisions. A change to a shared role affects a new revision only. Validate actual runtime capabilities again on start.

### Example compiled fragment

This is an excerpt of a future v2 execution document. The compiler resolves the referenced role, binding, reports and node IDs against the complete document. It is never passed to the v1 reader.

```json
{
  "id": "score",
  "kind": "agent",
  "assignments": [
    {
      "id": "staff-review",
      "role": "staff",
      "primary": "reasoning",
      "fallbacks": ["alternate"],
      "permission": "read-only",
      "inputs": [
        { "from": "review", "report": "review.v1", "select": "current-head" }
      ],
      "returns": "scores.v1"
    }
  ],
  "decision": "score-review",
  "edges": [
    { "outcome": "pass", "to": "test" },
    { "outcome": "fix", "to": "plan", "consume": "reviewFixes" }
  ]
}
```

Here `score-review` selects the built-in policy implemented in one domain function. Charging a review correction also charges total and per-issue allowances. A custom template can define another bounded route but cannot redefine a built-in policy under its reserved identifier.

## Report acceptance matrix

Every live report envelope carries schema version, run, snapshot digest, visit, assignment, attempt, producer source event, parent artifact IDs and digests, requested and actual model, timestamps and status. Include approved scope, original base, parent and current head where relevant. Persist a plain structured payload and derive a Markdown report from it. The actual role prompt and ordered skills come from the [authoring library](../../templates/full-team/README.md).

| Contract | Payload and mandatory validation | Application result |
| --- | --- | --- |
| requirements.v1 | Draft revision, goal, criteria with unique IDs and expected results, assumptions, exclusions and unresolved questions. Verify request and previous draft linkage. | Derive digest, display changes, create a human question. Reject approval while blockers remain. |
| plan.v1 | Scope digest, expected parent, tasks with paths, predecessors, criterion IDs, issue IDs, verification and rollback. Dependencies must be acyclic. | Require exact accepted issue coverage, permit no scope expansion. Reserve the isolated implementation. |
| implementation.v1 | Parent and new head, changed paths, attempted issue IDs, check evidence and risks. Compare with actual Git inspection. | Invalidate previous review and tests. Require a new tree and direct expected parent for the first release. |
| review.v1 | Head, reviewed baseline, findings and rechecks for prior accepted IDs. Each finding has trigger, impact, location, evidence and correction. | Persist the new review set and recheck ledger. Disallow silent disappearance of previously accepted issues. |
| scores.v1 | One finite numeric score in [0, 10] and evidence-backed reason for each finding. | Compute accepted IDs using strict greater-than-five. Missing, repeated and foreign IDs pause. |
| test.v1 | Tester assignment, tested head, environment, commands or manual checks, criteria coverage, evidence and defects. | Join exactly the snapshotted assignments. A failed coverage prerequisite is distinct from a completed test that found a bug. |
| bugs.v1 | Canonical issue, source aliases, reproduction, rationale and one of valid, invalid or unresolved. | Unknown evidence pauses. Any valid issue returns to planning. Preserve the aliases in the next recheck. |
| final.v1 | Accepted scope, commit chain, criterion outcomes, evidence digests, advisory decisions, rejected defects, limitations and usage. | Reconcile independently with the journal. Complete only after a verified artifact index and final report are linked. |

A human decision is written by the trusted answer use case. It is never decoded as an agent report. Do not trust an agent-supplied model, path, timing, cost or commit identifier when a supported authority can verify it. Missing required proof means a visible pause.

## Transition mechanics

**Do not run the simulator as a scheduler.** [replay](../../src/application/replay.ts) consumes a preordered fixture and [decide](../../src/domain/decisions.ts) mutates only a private in-memory run. Extract equivalent pure decisions gradually. Convert Sets and Maps into stable arrays or keyed records at the codec boundary. Never serialize those objects with plain JSON and assume their contents survived. Preserve v1 behavior with comparison tests after each extraction.

| Operation | Guard and event order | Cursor and counter effect |
| --- | --- | --- |
| Start | Resolve revision, base and policy. Append RunStarted, VisitOpened and DispatchReserved. | Open interview once. Consume one visit, zero fixes. |
| Receive | Verify assignment, lease, sequence, parents, head and schema. Stage files, then append ReportAccepted and the computed decision. | Next visit or waiting state. Partial output never moves the cursor. |
| Confirm | Compare actor, digest and version. Append QuestionAnswered, then reserve one follow-up. | Approve opens planning. Revise opens another interview without resetting the run. |
| Correct | Compute the full accepted batch. Check every applicable limit before increments. Append CorrectionRequested with IDs and charged counters. | One planning visit, one total grant, one review or QA grant, one attempt for each canonical issue. No charges on rejected transition. |
| Fan out | Freeze group ID, head and members. Reserve one operation per assignment. | A single test visit with a group state. Retry one assignment under a new attempt. |
| Join | Last valid acknowledgement checks set equality, proof and coverage within the transaction. Append TestsJoined once. | Open validation once. A second delivery sees the prior receipt. |
| Complete | Check latest approved scope, latest head, no accepted issues still open, exact coverage and present hashes. Append Finalized. | Immutable terminal status. Export is a separate read operation. |
| Pause or cancel | Commit barrier first, request stops, reconcile in-flight effects and release leases safely. | No further dispatch. Resume uses the last verified cursor, never an optimistic UI state. |

**Counter semantics.** Charge a visit at opening. Test fan-out counts as one test visit and records separate invocation counts. A provider fallback is a new attempt within that visit. A correction is a new visit and a charged round. Include interview loops in the 100-visit ceiling. Enforce review 3, QA 3, cumulative 5 and per-issue 2 from the starter snapshot. Do not derive elapsed time from streamed model claims. Use recorded active intervals and a trusted clock. Sum the union of simultaneous tester intervals for the run. Preserve the [starter limits](../FULL_TEAM.md#limits-in-the-starter-template) independently from contributor CI.

**Stable identity.** Keep an original occurrence per report and a canonical issue per defect. Exact ID matches with compatible evidence can join. A renamed item requires explicit alias evidence such as the same failing criterion, reproduction and affected behavior. Conflicting matches pause. When IDs join, retain all charged rounds by distinct round ID. Never sum duplicate observations of the same correction. Rerunning a previous reproduction closes an issue only with affirmative evidence at the new head.

**Admission and fallback.** Resolve assignment overrides over role defaults. Intersect user grants, project policy, host, role, skill requirements and tool capabilities. A missing primary is a configuration error. On classified quota or rate limit, reconcile effects and advance once to the next authorized distinct provider-instance/model pair. Use a new thread on a binding change. Preserve approved input digests and deadlines. Denial, cancellation, unknown charge, mismatched identity or an uncertain write cannot advance the chain. If the host hides retries or cannot enforce a restricted role, block that assignment.

**Termination test.** Give an accepted issue two fixes, rename it, switch models and restart. On a third request the canonical count remains two, no operation is scheduled and the user sees the issue history. Exercise the same fixture with four unique accepted issues and one mixed QA batch to prove the shared limit cannot be reset by switching gates.
