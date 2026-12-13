# Orchestra implementation blueprint

[Product contract](FULL_PLAN.md) · [Delivery and acceptance IDs](DELIVERY.md) · [Architecture rules](ARCHITECTURE.md) · [Handoff](HANDOFF.md)

Use this document to turn a work package into a small engineering spec. It specifies the proposed build. The repository currently implements the v1 template compiler, pure decisions, event validation and offline replay. Proposed paths below become files only when their first caller exists. The worked examples are design fixtures. They are not installed services.

| If you own | Read next | What to implement first |
| --- | --- | --- |
| Workflow engine, roles or provider choice | [Execution contracts](implementation/engine.md) | Run the approval example, then port the stale-answer case to a test |
| Persistence, file handoffs, Git or crash recovery | [Storage and transactions](implementation/storage.md) | Prove one command receipt, event and planning intent commit together |
| T3, editor, views or Windows lifecycle | [Host and presentation](implementation/host.md) | Verify the minimum T3 capabilities with two fake roles |
| A feature from the backlog | [Implementation order](implementation/build.md) | Select one change, its files, dependency, tests and stop condition |
| Implementation quality | [Coding guidelines](implementation/coding.md) | Locate the rule owner and write the first observable failing test |

## Design choices

1. **One repository, one TypeScript core.** Keep the current npm project, ESM, strict checking and erasable TypeScript. Use explicit `.ts` imports and `import type`. Do not convert to a workspace just to separate layers. Add a host or UI build target only when a supported entrypoint needs different compiler settings.
2. **One owner per run.** Implement the first driver in memory with deterministic test collaborators. The preferred production candidate is T3's durable workflow engine. Select it only after W01 proves the full contract. The local Windows fallback uses one Node process and SQLite. Both consume the same compiled plan and pure decision functions. They never schedule each other. Persist the owner and its version. An active run cannot change owners.
3. **One place for rules.** Keep Full Team decisions in the domain. The driver translates a returned decision into recorded events and allowed work. The model supplies evidence. The UI requests a command. Neither supplies the next cursor or a permission grant.
4. **One record of truth per fact.** The immutable snapshot owns the run's configuration. The selected execution owner records state transitions, accepted decisions, the effect ledger and counters. The verified Git repository owns commit truth. Artifact bytes are immutable and addressed by digest. Views and search indexes are disposable.
5. **One UI implementation behind a capability check.** Start with plain read models and a fake host. Bind React to the approved surface only. Evaluate React Flow for the editor while preserving an equivalent list. An independent executable owns install and repair. It has no right to modify T3 files.
6. **One unit of external work at a time per assignment.** Admit bounded parallel reads and isolated tests. Only a leased Implementer may mutate a given workspace. A crash can cause repeated delivery. It must not cause a repeated commit.

### Runtime topology

```mermaid
flowchart LR
  User[Composer or run panel] --> Intent[Command decoder and actor binding]
  Intent --> Use[Application use case]
  Use --> Rules[Pure domain decision]
  Rules --> Use
  Use --> Commit[Commit transition and intent]
  Commit --> State[(Selected durable authority)]
  State --> Dispatch[Claim one pending operation]
  Dispatch --> External[Agent or workspace adapter]
  External --> Decode[Typed result and artifact verification]
  Decode --> Use
  State --> Views[Read projections]
  Views --> User
```

The diagram represents calls and data flow. The [dependency diagram](ARCHITECTURE.md) represents source imports. In code the application owns function types. The composition root passes in concrete adapters. The persistence adapter cannot invoke a provider, and a provider callback cannot advance a cursor directly.

### Execution-owner decision table

| W01 evidence | Shipping decision | Code excluded from the chosen path |
| --- | --- | --- |
| Host supports durable decisions, observable attempts, correlated replies, trusted approval, cancellation, write reconciliation and necessary data access | T3 workflow driver. Persist required application records in the supported host store. | No local scheduler, local retry timer or second writable run database |
| Durable workflow contract fails, but supported T3 operations provide safe dispatch, status, cancellation and event correlation | Record the fallback decision. Use the local driver and storage design in this blueprint. | No T3 workflow wrapping the local engine and no second retry owner |
| Neither interface can prove safe execution | Keep the fixture driver. Record the missing upstream capability and its failing experiment. | No live writable agents or production installer claim |
| Execution succeeds, but bundled composer integration fails | Continue the independent engine proofs. Request an upstream surface or an explicit product scope decision. | No overlay, silent provider substitution or alternate frontend installation |

A successful host experiment must cover an interrupted write and a repeated delivery. A two-message happy path cannot establish the first row. A host lacking trustworthy user identity may use a separately authenticated local confirmation boundary only after that boundary itself is demonstrated.

## Source layout and ownership

The entries marked existing are the current starting points. Other entries describe target responsibilities. Keep related functions together until a second use case needs a separate boundary.

```text
src/
  domain/
    team.ts                    existing v1 routes, role validation and slot selection
    decisions.ts               existing v1 decisions, extract reusable rules incrementally
    approval.ts                question identity, scope match, approve or revise
    graph.ts                   executable nodes, edge checks and bounded cycle proof
    evidence.ts                required coverage, issue identity and dispositions
    progress.ts                budgets, advancement, no-progress and completion proof
    binding.ts                 resolved candidates and capacity-only fallback
  application/
    replay.ts                  existing in-memory reference entry
    commands.ts                typed user intents and command results
    run.ts                     assemble current state and apply committed events
    start.ts                   preflight, immutable snapshot and start deduplication
    answer.ts                  actor check and one answer transaction
    dispatch.ts                reserve and claim work, then call the selected adapter
    receive.ts                 correlate, validate, stage evidence and advance
    recover.ts                 reconcile pending operations, deadlines and cancellation
    library.ts                 validate and publish reusable revisions
    views.ts                   project run, history and artifact summaries
    ports/                     small function types grouped by actual caller
  adapters/
    team-schema.ts             existing v1 Zod boundary, preserve strict validation
    template.ts                existing verified default catalog
    events.ts                  existing fixture event decoder
    contracts/                 v2 graph, command, event and report decoders
    artifacts/                 rooted local file store and Markdown renderers
    git/                       inspect, prepare workspace, verify change and reconcile
    t3/                        version probe, host thread mapping, model options and events
    memory/                    deterministic tests, or keep in tests/support if test-only
    sqlite/                    local-owner option only, transactions and migrations
    windows/                   optional IPC, lifecycle, registration and capability checks
  presentation/                only after UI proof, React controls and view adapters
    composer/                  toggle, picker and start confirmation
    designer/                  library, inspector, graph and list
    run/                       chat activity, timeline, questions and artifacts
    history/                   project filter, summary, reopen and export
  entrypoints/                 selected composition roots, one per actual process
  simulate.ts                  existing offline composition, remains supported
templates/full-team/           role assets and v1 manifest
scripts/                       build, authoring validation and demo, no production state
tests/                         node:test files, shared fixtures and fake collaborators
```

### Dependency rules to enforce in CI

| From | Allowed | Test to add or preserve |
| --- | --- | --- |
| Domain | TypeScript primitives and other domain modules | Reject filesystem, clocks, SDKs, Zod, React, environment reads and application imports. Supply current time, identity and IDs as values. |
| Application | Domain, other use cases and application-owned types | A fake adapter satisfies the same small function contract. No dependence on concrete clients or serialized wire formats. |
| Adapter | Inner types and its own external libraries | Allow `node:fs` only in file-facing adapters, Git process execution only in the Git boundary, and SQLite only in its store. New exceptions need an import test. |
| Presentation | Public view/command types, React and its own UI dependencies | Never import journal, Git, storage, T3 server implementation or provider clients. UI sends commands through an injected client. |
| Entrypoint | Concrete adapters and relevant inner modules | Only composition and lifecycle. No scoring, fallback or retry decisions here. |

Extend [the current AST dependency test](../tests/architecture.test.ts) before adding layers. It currently recognizes only domain, application and adapters, and permits Zod and template JSON for adapters. Check file-level subdirectories for new native imports. Reject nonliteral dynamic imports and escaping paths. A future project alias needs resolution before applying the same checks. Prevent an unclassified subdirectory from bypassing inspection. Add a deliberate illegal import fixture to prove the test fails.

**Build details.** Keep [tsconfig.json](../tsconfig.json) for core checking and [tsconfig.build.json](../tsconfig.build.json) for emitted Node code with rewritten imports. The current build does not configure JSX. Put a future host web bundle in a separate client build with JSX and host-compatible React versions. Keep browser code out of the Node include set. New top-level test files under `tests/*.test.ts` run automatically. If tests move into subfolders, update [the npm scripts](../package.json) and both CI operating systems before moving the tests. The current build and demo must remain available on machines without T3.

## Wiring the first working route

Use this order to trace a real request from an outer boundary without relying on a framework.

| Order | Responsibility | Output and error behavior |
| --- | --- | --- |
| 1 | Entrypoint binds trusted session, project, clock, ID generator, journal, provider and workspace functions. | An authenticated context. Reject before loading a run if the project is inaccessible. |
| 2 | Decoder validates an unknown request, sizes, schema version and allowed keys. | A typed command with no authority-bearing actor field supplied by the client. |
| 3 | Use case derives the request digest and checks an existing receipt before state version. | Replay the stored response for a true duplicate. Reject a different payload using the same key. |
| 4 | Read run, pinned revision, question or attempt and effective grants. Call one domain decision. | A typed rejection, pause or transition with explicit next work. No provider or file access in this step. |
| 5 | Append the decision, update the current state, close the question, record the receipt and reserve the next operation atomically. | Either all are durable or none. On conflict reload and check the receipt before reporting stale state. |
| 6 | After commit, notify the UI and let the selected owner claim the operation. | A UI disconnect loses no work. A pending operation without a notification is discoverable after restart. |
| 7 | Dispatch with the stable key. Save external reference. Map a reply into verified artifacts and a typed result. | Record accepted evidence through the same decision path. Unsafe or unknown effects enter reconciliation. |
| 8 | Project committed events into all views. | Every surface exposes the same latest sequence. Rebuilding a projection never sends another command. |

The first implementation stops at step 5 with a pending Planner intent. A test proves exactly one intent exists. W06 and W07 introduce actual dispatch and the first interactive route. Use the [file-by-file guide](implementation/build.md) for the recommended order. A capable agent should be able to implement that slice without credentials, T3 registration or a choice of production database.
