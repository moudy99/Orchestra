# Orchestra implementation plan

[Documentation index](README.md) · [Handoff](HANDOFF.md) · [Feature register](../specs/README.md)

## Product contract

A Windows user installs Orchestra, opens official T3 Code and sees an Orchestra control beside the model selector. Turning it off restores normal chat. Turning it on offers saved workflows and a visual builder. The default Full Team accepts a feature request and returns a reviewed and tested result. Preserve the bundled frontend, settings, credentials and updater.

This is the target. No supported automatic composer extension was found in the initial source inspection. A provider, browser panel or custom frontend changes the activation experience and needs an explicit product decision. Never patch application archives, inject scripts or silently change trusted sources.

## Baseline

The TypeScript demo replays synthetic events. It checks approval, report coverage, correction limits, revision changes and completion. An independent selector models quota fallback. No real agents, GUI, installer, background process, automatic Git operations or durable store are implemented. See [architecture](ARCHITECTURE.md) and [Full Team](FULL_TEAM.md).

## Delivery sequence

001 and 002 are the first feature identifiers. Assign a fresh number for each subsequent spec. Each gets a separate branch, spec, plan, tasks, progress record and PR. Follow the [documentation rules](DOCUMENTATION.md). Continue independent core work while host support is uncertain.

### 001 · Prove the T3 surface

1. Capture installed desktop and server versions and matching source tags. Compare stable and nightly capabilities separately. Review registration, API stability, providers, events, permission and trust requirements.
2. Record a clean Windows profile baseline including chat, files and update channel. Test a minimal official composer contribution if available. Record a negative result if unavailable.
3. Compare explicit ACP registration and custom frontends separately. Verify actual workflow choices, model display and activation steps. Only test changed trust settings on an authorized disposable profile.
4. Exercise two mock models with independent threads and a typed handoff. Test duplicate events, reconnect, cancellation and permission denial. Test removal and incompatible host versions.
5. Record a compatibility matrix, rollback, unsupported behavior and execution ownership. Present the upstream contribution, provider or approved frontend choices if the stock button remains unavailable.

**Exit** · Reproducible evidence and a route decision. Do not promise the requested integration until a stock-profile test passes.

References include [ACP](https://github.com/pingdotgg/t3code/blob/v0.1.14/docs/user/providers-acp.md), [workflow API](https://github.com/pingdotgg/t3code/blob/v0.1.14/skills/t3-workflows/SKILL.md) and [custom frontends](https://github.com/pingdotgg/t3code/blob/v0.1.16-nightly.20261211.6081/docs/user/custom-frontends.md). Use the matching tag for each experiment.

### 002 · Editable role library

Give each of nine roles a folder with a definition, system prompt and scoped skills. Reuse the staff role in both gates. Resolve only local assets in the template. Validate missing files, duplicate IDs, assignments and permissions. Keep product prompts independent from contributor skills.

**Exit** · A reader can reach every role from the README. Incomplete definitions fail validation. Run the offline tests including a one-tester variant and confirm unchanged outcomes.

### Workflow authoring contract

Build a versioned authoring format beyond the fixed Full Team fixture. Include stable step IDs, role name, model, fallback order, prompt digest, skills, permissions, output schema and timeout. Support agent, confirmation, branch, parallel, join, bounded repeat and end nodes first.

Compile an immutable snapshot. Reject duplicate IDs, missing targets, unreachable nodes, incomplete joins, unbounded cycles, invalid report mappings and privilege escalation. Use typed conditions with allowlisted comparisons. Never evaluate user code in a condition. Keep canvas positions separate from decisions. Validate at import and save, linking errors to the affected node without losing edits.

**Exit** · Round-trip Full Team and a one-tester variant. Reject cycles without limits. Editing a saved workflow cannot mutate a live or historical run. Version changes include migration, fixtures and rollback.

### Durable execution and reports

Use the result of 001 to choose one execution owner. Prefer T3 Workflows if checkpointing, typed handoffs, cancellation and permissions meet the contracts. Consider a local Node service and SQLite only if necessary. Do not run two retry loops.

- Assign stable run, step, round and attempt IDs. Record the workflow snapshot, workspace, base revision and start key. Deduplicate repeated start requests.
- Distinguish queued, running, waiting for user, paused, failed, cancelled and completed. A retry creates an attempt. A correction creates a round. Cancellation prevents new dispatches and reconciles active workers.
- Persist intent before dispatch. Persist a decision and next cursor together. Deduplicate provider events by source and sequence. Reconcile uncertain commits before retrying. Never repeat a write just because acknowledgement was lost.
- Save atomic Markdown and JSON artifacts under run, step, round and attempt directories. Validate relative paths, hashes and schemas. Pass only explicit references and relevant evidence. Keep credentials and unrelated conversations out.
- Rebuild views from snapshots and ordered events. Missing or corrupt artifacts must pause with recovery instructions. Define local retention and deletion before collecting real history.

**Exit** · Simulate crashes before dispatch, after a reply, during report write and after commit. Recovery yields no duplicate writes, skipped gates or overwritten evidence.

### Provider execution and approval

Use fixture adapters before an authorized live run. Resolve every slot to a provider instance and model. Record requested and actual bindings. Verify whether a provider accepts a real system message or only a role brief, and expose that distinction. Stop before dispatch when a required capability is missing.

The analyst asks focused questions and records exclusions. Bind approval to user identity and requirements revision. New scope invalidates approval. The planner receives the approved document, accepted IDs and latest head. Only the implementer can edit and commit within repository permissions. Verify the base before writing. Record the new head and never publish by default.

Classify failures as quota, rate limit, authentication, permission, cancellation, timeout, malformed result or unknown. Switch models only on confirmed capacity failures and after reconciling prior effects. Skip duplicate provider/model pairs. Preserve successful steps. Pause on unknown outcomes or an exhausted chain.

**Exit** · Demonstrate approval, denial, quota switch, missing model and interrupted write. Record tested limitations per provider.

### Review, testing and convergence

Review the latest commit and accumulated diff. Require an evidence-backed decision for each finding. Route scores above five to correction. Testers work in isolated copies at the same head with separate outputs. Join every required report. Preserve original IDs when merging duplicates.

Validate every bug independently. Send all valid defects through planning. Preserve unresolved issues across renames and omissions. Match by stable ID, behavior, location and evidence. Ask for help on ambiguous matches. Rerun review and testing after each correction.

Preserve [budgets](FULL_TEAM.md) across retries, reconnects and fallback. Add a no-progress check for unchanged content or repeated accepted issues with no new evidence. Display remaining IDs, attempt counts and recovery options when paused. Reconcile confirmed criteria, head, verdicts and report digest before completion.

**Exit** · Test scores 5 and 5.1, incomplete coverage, repeated issues, invalid bugs, stale results, exhausted limits and interrupted testers. No unresolved blocker may silently disappear.

### Composer and builder

Use the supported surface from 001. Match host React conventions. Add Orchestra, saved workflows and Create workflow. Preserve text and attachments through toggle, navigation and reload. Guard against duplicate sends. Show planned models, permissions, limits and unresolved configuration before execution.

Evaluate React Flow with typed nodes, labeled conditions, keyboard editing and an accessible list alternative. Provide undo, duplicate, rename, import, export, draft recovery and unsaved-change handling. Show actionable inline validation. Never persist component functions or use canvas coordinates to control order.

**Exit** · Verify keyboard-only use, narrow windows, long names, invalid loops, refresh mid-edit, draft retention and unchanged ordinary chat with Orchestra off.

### Live views and history

Chat aggregates child events by run, step and attempt with actual model badges. Show simultaneous testers separately. Link original threads. Workflow shows transitions, duration, round and remaining budgets. Artifacts exposes revisioned reports. History filters by project, template, status and date. Resume by sequence without losing scroll. Controls reflect acknowledged state instead of optimistic success.

**Exit** · Compare UI and event records after reconnect, a fallback, restart, pause and cancellation. Reopen an earlier run after editing its template. Verify missing artifacts are visible.

### Windows distribution

Detect supported versions without altering the host. Show the exact install footprint and trust requirements. Test clean install, update, rollback and uninstall in disposable environments. Preserve shared settings and reports. Disable incompatible integrations safely. Sign assets and publish checksums only under release authorization.

**Exit** · A maintainer can reproduce installation, a complete run and removal. Release notes include the tested version matrix, remaining activation steps, migration and recovery.

## Deferred scope

Implement dedicated adapters for other hosts only after the T3 experience is established. Defer a unified installer, cloud accounts, marketplace and generalized plugin system. Extract shared code when a second integration demonstrates a need.
