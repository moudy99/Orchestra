# Coding and review guidelines for Orchestra

[Full plan](../FULL_PLAN.md) · [Current architecture](../ARCHITECTURE.md) · [Target boundaries](../IMPLEMENTATION.md) · [Build sequence](build.md)

Apply these rules to new product code. Existing code can move incrementally behind characterization tests. These are design and review requirements. Only checks named in the current [package scripts](../../package.json) and [architecture test](../../tests/architecture.test.ts) are automated today.

## Choose a home before writing code

Trace a single request from an entrypoint to an observable result. Keep the smallest unit that can implement the behavior. The following example accepts a review score.

| Question | Owner | Review example |
| --- | --- | --- |
| Is this a known payload, with a finite score in range and allowed fields? | Adapter at the input boundary | Reject `"6"`, extra permission fields and unknown versions. Preserve an error path such as `scores[1].value`. |
| Does this attempt belong to the current user, assignment, scope and head? | Application retrieves trusted state. Domain compares the values. | A syntactically valid stale report must never clear the current head. |
| Which findings require work? | One domain decision | Prove exact ID coverage first. Scores strictly greater than 5 qualify. Do not round or duplicate the comparison elsewhere. |
| Can a correction be scheduled? | Domain evaluates current limits, issues and progress. | Return a reason and proposed changes without incrementing live counters. |
| How is it committed? | Application requests an atomic write through a narrow contract. Store adapter enforces it. | Persist the event, cursor, counter updates and pending operation together. |
| What should the user see? | Application projection and presentation | Show score, rationale and resulting action. Changing a label cannot change routing. |

**Dependency review.** A new import from an inner module to a more external module is a design defect. Move the external operation to an adapter and pass the needed capability into the use case. Allow only named imports for actual needs. Avoid a barrel file that re-exports every layer. Extend the AST test before introducing a new source directory or library. Use one test fixture containing a forbidden import so that a false pass is detectable.

## TypeScript conventions

- Keep strict checking, ESM, NodeNext resolution and erasable syntax. Use `import type` and explicit `.ts` paths in core code. Keep the Node source execution path and emitted JavaScript both working. Avoid TypeScript constructs requiring an extra runtime transform.
- Use singular nouns for values, descriptive verbs for actions and predicates such as `isCurrentAttempt` for yes/no questions. Include units in fields such as `elapsedMs`. Distinguish `expectedHead`, `reportedHead` and `verifiedHead`. Use `stepId`, `visitId` and `attemptId` for their actual meanings.
- Use a tagged union when states have different required fields. A failed result should not carry an optional successful value. Exhaustively handle each known variant. Reject unknown external variants at the decoder. Keep impossible internal variants visible as programming errors.
- Accept `unknown` at input boundaries. Decode with strict schemas and explicit limits before mapping to inner values. Keep Zod and host Schema out of domain and application modules. Do not use `any`, non-null assertions, double casts or suppression comments to silence an unproved assumption.
- Prefer readonly inputs at boundaries. Build a new value for accepted transitions. A temporary local Map or Set for validation is fine. Decode and encode collections explicitly. Check duplicate IDs before inserting into a map.
- Use early returns for rejection. Keep the successful path readable in execution order. Extract a helper when it names a real decision, removes repeated rules or isolates an effect. Avoid a generic utility namespace, pass-through service and inheritance hierarchy. Do not split a function solely to meet a line count.
- Declare input and return types on public contracts. Infer unambiguous locals. Use options objects for operations with several easily swapped IDs. Keep a single obvious expression inline. Write comments to explain constraints such as why the receipt precedes the version check.
- Prefer the existing runtime and test libraries. A new dependency needs a concrete caller, supported runtime, trust and licensing review, a minimal test, and a removal path. Do not add a second state library or dependency injection container for a hypothetical future host.

### Example of one decision

This example assumes the decoder already checked numeric shape and range. It demonstrates exact coverage before scoring. In a production change extend the existing decision owner instead of leaving two implementations in use.

```ts
type Score = Readonly<{ id: string; value: number }>
type Scoring =
  | { kind: "incomplete" }
  | { kind: "clear" }
  | { kind: "correct"; ids: readonly string[] }

export function evaluateScores(expected: readonly string[], scores: readonly Score[]): Scoring {
  const missing = new Set(expected)
  if (missing.size !== expected.length) return { kind: "incomplete" }
  const accepted = new Set<string>()
  for (const score of scores) {
    if (!missing.delete(score.id)) return { kind: "incomplete" }
    if (score.value > 5) accepted.add(score.id)
  }
  if (missing.size > 0) return { kind: "incomplete" }
  if (accepted.size === 0) return { kind: "clear" }
  return { kind: "correct", ids: expected.filter(id => accepted.has(id)) }
}
```

Returning IDs in the expected order makes the outcome independent of report order. Empty expected and actual sets clear only after an authenticated reviewer has produced an explicit empty report. A missing report must never be converted to an empty array.

## Application and persistence

1. Authenticate the session and authorize the project before reading private data. Parse the command once. Do not accept client-supplied roles, actor identity, capability proof, counters or next steps as authority.
2. Bind a request key to one validated payload and actor. Check the stored receipt before comparing the current version. An old, successful command must remain replayable after its state changes. A different payload under that key is a conflict.
3. Load only the facts the decision requires. Supply the current time, generated IDs and access facts as values. Keep policy in synchronous deterministic functions. Apply a returned transition within the same concurrency boundary as the reads or check the expected version at commit.
4. A transaction callback can be repeated by its owner. Keep provider calls, subprocesses, filesystem writes and UI notifications out of it. Store pending work and perform it after commit. Check the stop barrier and lease before an external effect. Reconcile uncertain results before retry.
5. Give one owner responsibility for retries and bounds. Record physical attempts separately from logical work. Apply a capacity fallback only when the previous attempt is accounted for. Never catch a denied permission and try a less restrictive model.
6. Add a port only when a use case needs an external operation. Name the operation and use plain application values. A fake must expose the same conflict and failure behavior. Avoid contracts that return a database connection, host client or unrestricted command executor.
7. Keep persistence migrations ordered, transactional where supported, tested from the previous supported version and reversible through a verified backup. Preserve old snapshots or migrate explicitly. A new default cannot change an old run.
8. Log safe event codes and correlation IDs. Distinguish validation, permission, stale input, capacity, cancellation, uncertain effects and internal errors. A user-facing failure states the last confirmed progress, any unsettled work and a safe next action. Do not log raw prompts, paths, tokens, model streams or full error bodies.

## Adapter, UI and authoring rules

| Area | Design requirement | Test to request in review |
| --- | --- | --- |
| T3 and Effect | Keep injected host values at the adapter. Translate typed failures. Release subscriptions on interruption. Validate actual runtime identity and capabilities. | A late event after disposal cannot advance a new visit. A host retry cannot create a second write. |
| Git and files | Use an explicit verified root and argument vector. Resolve containment at access time. Verify expected parent, allowed changes and output digest. | Change a directory target, fail a hook, lose an acknowledgement and preserve unrelated work. |
| React | Use one committed view per run. Keep form input, focus, selection and pending edits local. Derive flags from the view. Effects manage external subscriptions with cleanup. Commands originate in explicit actions. | Remount, navigate Back, submit twice and reconnect. Count active listeners and commands. Test accessible names and focus. |
| Workflow editor | Have one edit reducer. List and graph dispatch the same edits by stable ID. Compile through the same validator on preview and publish. | Undo a removed edge, reimport, compare execution digests and reject a loop that bypasses a counter. |
| Role library | Edit the source manifest and role assets. Separate purpose, system prompt, allowed skills, inputs and report contract. Generate distribution JSON using `npm run team:build`. | `npm run team:check` plus permission, malformed report, missing asset and changed-snapshot examples. |
| Configuration | Read environment and host settings only at the outer boundary. Separate user grants, repository policy and product defaults. Never commit credentials. | Missing required fields produce a configuration error before dispatch. A fallback cannot send data to an unapproved destination. |

## Evidence for a pull request

- Start at a public behavior. Reproduce a failure or characterize the existing behavior. In `node:test` use strict assertions on decisions, durable evidence and effect counts. Avoid snapshots of incidental formatting, wall-clock sleeps, shared user profiles and paid providers in ordinary tests.
- Cover a valid example, invalid shape, semantic mismatch and boundary. For a mutation add duplicated, competing and interrupted delivery. For a new persistent field prove migration and rollback. For a UI command cover keyboard operation, busy state, conflict and recovery. A proof against a fake must say simulated.
- Keep top-level tests discoverable by the scripts. Use a fresh temporary directory and ownership-checked cleanup for Git or file tests. Close resources and restore mocks. Use a deterministic clock, IDs and controlled promises for concurrency.
- Run `npm run check`, `npm run demo`, `npm run build` and `node dist/scripts/demo.js`. Compare routes and counters in both demo traces. Run the [feature prerequisites](../DEVELOPMENT.md#select-an-existing-spec) for spec work. Inspect the staged diff for unrelated formatting and data.
- Record requirement → task → test → evidence in the active feature. Update canonical docs, index and handoff. Record unresolved risks. A reviewer must be able to name the rule owner, describe a failure before and after the change, and explain how to restore the previous behavior safely.
