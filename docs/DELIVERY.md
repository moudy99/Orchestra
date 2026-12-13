# Orchestra · From product plan to implementation

[Product plan](FULL_PLAN.md) · [Spec register](../specs/README.md) · [Handoff](HANDOFF.md) · [Contributing](../CONTRIBUTING.md)

This is an ordered backlog for discussion. It creates no new specs. W identifiers refer to packages of work and A identifiers to acceptance cases. A package can split into smaller specs when the acceptance evidence or implementation owner differs. Preserve the IDs in those specs so a later contributor can trace scope.

## Start here

Select a [proposed spec](FULL_PLAN.md#specification-backlog) within a work package. Follow the [Spec Kit procedure](implementation/build.md#turn-one-row-into-one-spec-kit-feature) to assign its stories, dependencies, files and tests.

1. Read the [host proof](FULL_PLAN.md#host-proof) and resume the unfinished [001 tasks](../specs/001-t3-integration/tasks.md). Capture the actual connected server, investigate a supported registration route and record an honest verdict. Do not change the installed app to force a demonstration.
2. Independently strengthen the offline contracts in W02. Start with a stale approval test and a stale head test using the real adapter boundary. Keep the proven v1 examples running. No live credentials are needed.
3. Select the execution owner only after the W01 experiments. Build one end-to-end slice from a user-approved fixture through one isolated change to the saved report before generalizing the editor. Use a disposable repository. Introduce a real provider only after the fake can replay disconnects, errors and retries.
4. Build the accessible editing experience using saved snapshots and deterministic fixtures while the stock contribution route is under investigation. Do not tie the runtime to a prototype UI. Integration and Windows distribution depend on a supported surface.

| Outcome | Work packages | Demonstration |
| --- | --- | --- |
| Feasibility | W01 | Two independent decisions on composer registration and runtime ownership |
| Reliable offline behavior | W02–W05 | Repeatable approval, handoff, correction, recovery and completion with fixture providers |
| Bounded local execution | W06–W09 | One permissioned run at known revisions, including quota, tester isolation and a crash |
| Editable team and native experience | W10–W13 | Author, start, follow and revisit the same pinned workflow with no loss of ordinary chat state |
| Windows pilot and release | W14–W15 | Install, update, rollback and remove with reproducible evidence |

## How to sequence work

The graph shows dependencies for demonstrated behavior. Experimentation with fixtures can begin sooner. A failed host proof blocks the affected integration, while the decision rules and editor can continue against fixtures.

```mermaid
flowchart TD
    Host[W01 Host proof] --> Runner[W04 Execution owner and recovery]
    Contracts[W02 Evidence types] --> Store[W03 Artifact store]
    Store --> Runner
    Runner --> Joins[W05 Corrections and joins]
    Runner --> Providers[W06 Provider capabilities]
    Providers --> Approval[W07 Interview and plan]
    Approval --> Git[W08 Isolated changes]
    Git --> Team[W09 Full Team demonstration]
    Joins --> Team
    Contracts --> Graph[W10 Authoring contract]
    Graph --> Editor[W11 Library and editor]
    Host --> Composer[W12 Composer]
    Team --> Composer
    Editor --> Composer
    Composer --> Views[W13 History and live views]
    Views --> Package[W14 Windows package]
    Package --> Pilot[W15 Pilot]
```

### First useful demonstrations

| Demonstration | Smallest setup | Decision it unlocks |
| --- | --- | --- |
| Can we install an action? | One inert command in the stock composer with reliable removal. No model or workflow. | Confirm the host contribution route or request an upstream change. |
| Can we trust a handoff? | Two mock child threads, one artifact, one human answer, one forced restart. | Select one execution owner and establish how an external effect is reconciled. |
| Can the team deliver a correction? | One disposable repository, one accepted review finding, one tester, one final report. | Prove the single-writer path before expanding parallelism. |
| Can a user author that team? | Duplicate the starter, change two model assignments, change one branch condition and save. | Prove the editor preserves the same semantics as the runtime. |
| Can we hand the installer to someone else? | Fresh supported Windows account, no developer tooling, realistic project, upgrade and uninstall. | Decide whether the package can leave the pilot. |

### Stop conditions and ownership

| Uncertainty | What to measure | Decision owner and consequence |
| --- | --- | --- |
| No stock contribution contract | Activation actions required on the exact supported build | Product owner accepts an explicit alternate experience or keeps native release blocked. |
| Host retries or insufficient permissions | Number of actual writes after interruption, denied operations and recovery | Runtime maintainer rejects an unsafe execution path. Keep those capabilities disabled until proved. |
| Unknown data destination or model identity | Compare requested and returned provider, model, context and effective access | User confirms a permitted destination. Otherwise stop before disclosing project data. |
| Conflicting staff and tester evidence | Reproduction on the pinned commit with the original criterion | Human adjudication after unresolved evidence. Neither a timeout nor the last model's opinion closes the issue. |
| State migration or installer rollback cannot recover history | Restore the previous compatible copy and compare artifact digests | Release maintainer stops distribution until recovery passes. |

## Work packages

### W01 · Host and execution proof

**Covers P1, P2, P5, P6 and P8.** Continue spec 001. No implementation dependency.

- Verify the installed and connected versions independently. Trace discovery, registration, render, events and removal against one matching tag at a time. Use the [research record](../specs/001-t3-integration/research.md) and add the date, profile type and result for each experiment.
- Build a fixture with Agent A producing a typed reference and Agent B echoing its digest under a distinct model. Include a human question and a fake durable write. Compare host attempts, child thread IDs, requested and actual model, cancellation, replay, tool denial and disconnect behavior.
- Record whether host retries can be disabled, observed or made harmless for writes. Record what happens when Labs is disabled during a run. Compare the stock route, ACP and an explicitly approved alternative separately.
- **Exit** when A01–A03 have evidence or a documented negative verdict. If blocked, identify the smallest missing host contract and which independent work remains possible. Undo all disposable registrations.

### W02 · Evidence types and decision parity

**Covers P3, P4 and P7.** Can start now. Touch the decoder, plain domain types, replay tests and fixture factory.

- Keep the existing v1 decoder and introduce a versioned live envelope for a single role. Start with an approved draft, its identity, attempt and digest. Reject unknown fields, duplicate IDs, wrong revision, missing parent, invalid numeric ranges and hidden permission fields.
- Build report schemas for requirements, plan, implementation, review, scoring, testing, validation and summary. Test each producer with a valid minimal example and one that must fail. Return a typed error with a field location and safe message.
- Separate accepting evidence from choosing an outcome. Derive corrections from complete decisions. Avoid creating a second definition of the Full Team route table. Compare traces with the current demo.
- **Exit** when A04, A05, A09 and A10 reproduce the existing valid outcomes and reject incorrect evidence. The v1 demo remains runnable without access to the host.

### W03 · Artifact store and handoff reader

**Covers P4, P6 and P7.** Depends on W02's envelope. Use a temporary directory adapter first.

- Generate an immutable per-attempt folder. Validate names and paths before access. Implement bounded reads, atomic writes, checksum verification, report-to-parent links and a deterministic index. Use the same writer for Markdown and structured data.
- Test same filenames from different Staff steps, two testers finishing together, a previous revision reopened after another edit, Windows junctions, missing references and a simulated disk-full error. Keep an orphan record for reconciliation.
- **Exit** when A06 and A16 show that the Planner receives only permitted inputs and an interrupted write cannot pass completion. Roll back by removing the disposable root or restoring the verified previous index.

### W04 · Commands, ordered events and recovery

**Covers P4–P7.** Depends on W02–W03 and the execution decision for the real adapter. An in-memory model can precede that decision.

- Build the minimal command path for start, answer, accept result, pause, cancel and resume. Make state version and deduplication explicit. Record dispatch intent and acknowledgement separately. Replay must be side-effect free.
- Add journal persistence through the selected single owner. Reserve operations atomically, reclaim stale leases after reconciliation, perform checkpoint validation and resume one pending action. Introduce a fake clock and an interrupt hook at each boundary.
- **Exit** when A07, A08 and A14 produce identical final ledgers after retries. Restore a previous test database or remove the disposable workflow for rollback.

### W05 · Corrections, convergence and parallel joins

**Covers P3, P4 and P7.** Depends on W02 and W04. Reuse the [existing decision rules](../src/domain/decisions.ts).

- Model accepted items with stable IDs, aliases, resolution history and evidence. Charge a round once per accepted batch. Carry linked unresolved issues through subsequent commits. Detect identical trees even when the commit identifier changes.
- Add a coordinator that snapshots group membership, records each tested head, joins exact coverage and permits retry of one interrupted tester. Make deadlines and remaining counters visible in pause reasons.
- **Exit** when A09–A12 pass for both the standard team and a one-tester variant. Keep the offline event fixture as a regression oracle.

### W06 · Provider capabilities, prompts and fallback

**Covers P3, P5 and P7.** Depends on W01's provider evidence and W04. Use two mock providers before live requests.

- Resolve binding, permission ceiling, model options, system channel, ordered skills, output schema, context limit and data destinations. Persist requested and actual identities separately. Record unsupported settings in preflight.
- Translate provider events to classified failures and progress. Test duplicate provider slots, quota at dispatch, quota after partial output, uncertain edits, missing primary, unavailable alternate, malformed result, unknown billing and permission denial.
- **Exit** when A03, A13 and A17 pass and a reviewer can identify who received which inputs. Switch back to fixtures if any essential capability is unverified.

### W07 · Interview, confirmation and plan

**Covers P4 and P7.** Depends on W03, W04 and W06. Start with a human-facing fixture independent of the final composer.

- Ask only unanswered questions. Build an approval view with numbered criteria, examples, exclusions, uncertainties and changes from the prior draft. Lock the subject and actor to one pending question.
- Write the approved requirements and versioned Markdown plan. Map each task to an acceptance criterion or correction ID. Require a new decision when a correction expands scope. Resolve the actual base before implementation.
- **Exit** when A04 and A06 demonstrate revise, approve, conflicting tabs, stale decisions, missing permissions and successful resumption after restart.

### W08 · Isolated implementation and revision proof

**Covers P4 and P7.** Depends on W04, W06 and W07. Use a throwaway repository with a known initial commit.

- Detect dirty work, select an authorized isolated worktree, acquire a write lease and check parent identity. Exercise an allowed change, unexpected path, failing test, failed commit hook and an unrelated user edit. Record the exact staged delta and verified commit.
- Interrupt after Git commits but before acknowledgement. Prove that a restart finds the same commit or pauses. Exercise cancellation with a dirty workspace. Verify that no push or merge occurs.
- **Exit** when A08, A14 and A15 preserve all user changes and create exactly one intended revision. Publish cleanup instructions for retained worktrees.

### W09 · Full Team end to end

**Covers P4–P7.** Depends on W05–W08. Use the [rename example](FULL_PLAN.md#worked-example) as the reference journey.

- Run a single complete route first. Add a mixed review batch, fix one accepted issue, then find a functionality defect in two independent testers. Correct it and rerun every gate. Force one alternate model and one reconnect.
- Compare each rendered artifact, event and commit. Verify the final report includes every approved criterion, current evidence, remaining risks, advisory disposition and actual provider identity. A blocked check cannot vanish from the final report.
- **Exit** when A09–A17 pass. Label local fixtures, real host with mock agents and authorized live runs separately. A successful simulation is sufficient to continue building, insufficient for release.

### W10 · Editable graph and revision compiler

**Covers P3, P4 and P8.** Depends on W02. Compare against W05 before using the result to run live teams.

- Create an independent editable format with a reader, validator, pure compiler and execution digest. Use explicit node types, edges and conditions. Confirm type compatibility at each binding and bound every possible cycle. Preserve stable role and assignment identity.
- Import the v1 template, duplicate the Staff assignments with different model settings, remove two testers, add a custom read-only role and export a credential-free bundle. Reject unsafe imports before touching the library.
- **Exit** when A18–A19 prove round-trip behavior, deterministic compilation and rollback to the prior template. Keep the starter assets read-only.

### W11 · Library and visual editor

**Covers P2 and P3.** Depends on W10. Prototype against fixtures until W01 proves placement.

- Build the picker, search, duplicate, rename, archive, restore, import, export, revision comparison and recovery flows. Then add node editing, labeled edges, list mode, accessible error navigation, undo and preview.
- Test an invalid saved draft, two simultaneous editors, accidental deletion of a required edge, a copied skill, long model IDs, keyboard-only connection, hidden overflow, stale form submission and browser navigation. Never update an active run on save.
- **Exit** when A18–A20 work without drag gestures or a provider key. Preserve the prior revision for rollback.

### W12 · Native activation and chat

**Covers P1, P2, P5 and P6.** Requires a confirmed surface from W01, a functional slice from W09 and saved flows from W11.

- Contribute exactly one Orchestra action. Bind the current project, thread, draft and selected workflow to preflight. Preserve the ordinary model and attachment state. Show access, destinations, costs, available alternatives and missing capabilities.
- Connect one acknowledged submission to one run. Add human decisions, role separators, actual model badges, child thread references, progress and per-attempt errors. Verify the prior ordinary draft survives a rejected start.
- **Exit** when A01, A20 and A21 pass on the supported host. Remove the contribution and verify the ordinary composer as rollback.

### W13 · Workflow, artifacts and history

**Covers P5–P7.** Depends on W03–W05 and W12 for host verification.

- Project the same event sequence into all views. Display repeated visits, parallel progress, budgets, next action, tester coverage and correction lineage. Link to immutable reports and the affected revision. Make late events visibly stale.
- Build project-scoped filters, pagination, read-only reopen, resume, rerun from a snapshot, export preview and deliberate deletion. Exercise a removed provider, renamed project, archived workflow and missing report.
- **Exit** when A16 and A21–A23 pass after a restart and an intentionally damaged projection can be rebuilt without re-execution.

### W14 · Windows installation and compatibility

**Covers P1, P2, P7 and P8.** Requires W01 and W12. Integrate W13 before pilot.

- Select a packaging mechanism using a scored comparison of registration support, user privileges, upgrade safety, startup, size and rollback. Produce an install manifest, compatibility test, migration backup, disable path, repair path and uninstaller.
- Exercise install with T3 closed and running, repeat install, incompatible update, corrupted download, interrupted migration, downgrade and removal with retained history. Compare the official application, account state and channel before and after.
- **Exit** when A24 and A25 pass on every claimed build pairing. Remove unsupported combinations from the support matrix.

### W15 · Pilot and release decision

**Covers P1–P8.** Requires W09–W14 and explicit authorization for real providers, installation and distribution.

- Run a clean Windows pilot over representative repositories. Have a second maintainer reproduce the proof from only the docs. Record errors, user steps, measured launch and recovery time, usage, cleanup and remaining limitations.
- Run the full release matrix, inspect privacy and rollback evidence, verify signatures and license inventory and prepare release notes. No automatic publication on a successful pilot.
- **Exit** when the required product outcomes have direct evidence and the owner accepts remaining limitations. Otherwise keep the build internal and publish the precise missing proof in the handoff.


## Acceptance scenarios

Each case names a concrete stimulus and an observable result. The future spec should supply fixture values, expected event order, forbidden effects and a captured evidence path. Record a negative result when a host capability is unavailable.

| ID | Exercise | Pass condition |
| --- | --- | --- |
| A01 | With a clean supported profile, install Orchestra once and open an existing and a new thread. | One labeled action appears beside the normal model controls. The bundled frontend, provider selection, sessions, trust and updater are unchanged. Record any extra step as a deviation. |
| A02 | On a build without a compatible registration contract, attempt activation and launch ordinary T3. | Explain the unsupported capability. No patch, custom frontend switch, global provider replacement or forced channel change occurs. |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum. | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact. |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan. | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A09 | Evaluate empty review, 0, 5, 5.1, 10, a mixed batch, -1, 11 and a missing decision. | Only scores above 5 within range enter planning. Empty input requires complete empty coverage. Invalid evidence cannot pass. |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member. |
| A11 | Two testers report the same symptom and one unrelated defect. Staff confirms one, rejects one and leaves one ambiguous. | Preserve aliases, require evidence for every disposition and pause on ambiguity. All valid bugs return to planning and force review and fresh tests on the next head. |
| A12 | Exercise review rounds 3/4, QA rounds 3/4, total rounds 5/6, attempts per issue 2/3 and visits 100/101. Restart between visits. | The first value is allowed when other budgets permit. The second pauses before more work. A renamed unresolved issue retains its history. Test 30/240 minute boundaries separately. |
| A13 | Primary reaches quota, first alternate resolves to the same pair, next is available. Repeat with denial, cancellation and ambiguous write. | The unique eligible alternate receives the same approved context only in the capacity case. Previous steps stay complete. No write is repeated. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A15 | Use a dirty repository, unrelated changes, overlapping writers, failed hooks and a new external commit. | Never discard user data. Reject unexpected staged changes or parent. Report exact blocker. No remote push, reset or force update. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A19 | Create an unreachable node, incomplete join, missing fallback, malformed report mapping, two writers, escaping skill and loop that avoids its counter. | Each error identifies the failing control. A draft can be recovered. The invalid workflow cannot start or replace a working revision. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |
| A22 | Archive and rename the source workflow. Reopen an old run and choose rerun. | Old results use the pinned names and instructions. Rerun uses a new ID with preflight and fresh authorization. It cannot mutate the original. |
| A23 | Export a run, preview redaction, delete inactive history and try to delete an active run. | Export can be inspected without provider access. Only selected inactive evidence is deleted. Shared artifacts, user files and active runs survive. |
| A24 | Install twice, independently update T3, interrupt an Orchestra migration and roll back. | One registration, intact ordinary chat, no downgraded host, recoverable last compatible data and a clear compatibility verdict. |
| A25 | Uninstall with a saved report, pre-existing project, active session and a dirty implementation branch. | Preserve requested reports, sessions, account state, official updates and user Git data. Remove only owned registrations and clean disposable resources. |

## Evidence and release checks

| Level | How to reproduce | What the result proves |
| --- | --- | --- |
| Existing repository | Run `npm ci --ignore-scripts` on a clean checkout, `npm run check`, `npm run demo`, `npm run build` and `node dist/scripts/demo.js` | Current offline logic, import boundaries, skills, documentation, compilation and example trace |
| Contract fixtures | Drive typed commands with deterministic IDs, a fake clock and simulated provider transcripts. Compare complete event sequences and forbidden effects. | Decision and replay correctness for the tested cases |
| Repository integration | Use temporary Git repositories, temp artifact roots, interrupted writes and a controlled fake host. Verify file inventory, refs, parent and tree hashes before and after. | Actual filesystem and Git semantics within the fixture, independent of live T3 support |
| Host proof | Record package and connected server versions, active flags and profile isolation. Capture screenshots, sanitized event correlation and rollback. | Observed behavior for the exact host and tested surface |
| Authorized live pilot | Use an approved test repository, limited real provider access and a signed candidate installer. Record observed outcomes, failures and removal. | Suitability for the tested support matrix only |

For the pilot, measure a cold start, warm start, first visible role, reconnect and time to reopen a large run. Exercise a proposed stress fixture of 100 visits, 10,000 progress events and 1,000 history entries. Record machine details and distributions. Agree on latency and resource budgets after measurement. Require zero duplicate writes, zero unapproved dispatches, zero cross-project artifacts and exact agreement between the final report and the authoritative ledger in all release cases.

### Failure rehearsal

For each durable effect, stop immediately before intent, after intent, during execution, after the effect, after acknowledgement and before projection. Start a second client and attempt the same command. Collect command ID, operation ID, last cursor, actual side effect count, recovery decision and resulting head. The invariant is one verified effect or a visible unresolved state. A stale UI alone never proves that a write failed.

Use negative fixtures with renamed findings, missing skills, two alternate slots pointing to one provider, expensive retries, a partial file, a revoked permission, a denied tester, an offline provider, an unsupported host upgrade and a removed workspace. Redact all captured data. Include one proof of ordinary T3 behavior before and after each host-level experiment.

## Conversion to Spec Kit

1. Select one demonstrable outcome, its P IDs and A cases. Check [existing specs](../specs/README.md) and open PRs. Continue an existing spec when it already owns the work. Otherwise allocate the next free number at implementation time.
2. Create a matching numbered branch and folder from the current default branch. State the user story, scope, exclusions, unresolved choices, permission boundary, dependencies and success measures. Preserve exact threshold and error semantics.
3. In the technical plan give the affected files, adapter contract, state transitions, version migration, fixtures, failure behavior and rollback. Link the product decision and source evidence instead of copying unrelated work packages.
4. Make each task a single observable change. Include a failing test or reproduction, implementation, acceptance evidence, documentation and a safe stop condition. Run the [developer checks](DEVELOPMENT.md) and record whether evidence is simulated or observed.
5. Update the index, feature progress, task status and handoff in the same change. Open one dedicated PR when authorized. Do not bundle a second new spec. Do not claim a run, host feature, provider or release has passed without direct evidence.

**Example first independent slice** — W02, P4 and P7, A04 and the stale-scope part of A05. Start with a fixture containing two draft digests and one authenticated synthetic actor. Reject approval for the previous draft and prove that the same valid answer cannot schedule two plans. Leave UI, production authentication, the storage engine and real provider calls to their own decisions. In parallel, the existing host investigation can continue with W01.

### Progress for this planning branch

- 12 December 2026 · Reviewed the current code and role library, prior integration evidence, project decisions, installed manifests and matching upstream release. Updated the [product plan](FULL_PLAN.md) with the activation decision, workflow contracts, evidence and operational limits.
- 12 December 2026 · Derived W01–W15 and A01–A25 for later specification. The work packages are proposed scope. A scenario in this guide is a test design until it has an execution record.
- 12 December 2026 · Local baseline after PR 5. Spec Kit prerequisites for the existing review skills record, the 26-test repository check, both demo paths and the TypeScript build passed. These checks validate the existing repository only. Next resume W01 on the matching host version.
