# Design · One generic engine

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Decisions

1. **A pure state machine owns the rules.** `src/domain/graph-run.ts` decides what an outcome may be, what it binds, what it costs and when the run ends. It takes no clock, no provider and no globals, so every rule is testable without a runtime.
2. **Handlers are keyed by node kind, not step id.** `src/adapters/t3/kinds/` holds one handler per kind in `graph.ts`. Role ids come from the node's assignments, prompts from the revision's assets and models from the assignment's slot, so the same code runs the Full Team and a user's orchestration.
3. **Reports are keyed by report kind.** `src/adapters/t3/reports.ts` replaces the per-role schema table; a node asks for the schema its kind produces.
4. **Briefs are composed, not templated per role.** `composeBrief` joins the prompt asset, the skill assets, the task, the node's port inputs and the data rules.
5. **Approval always asks.** A request file is written by an agent, so it can never supply a mode. The only automatic path is an app answer carrying `thread-mode:<mode>`, which the workflow refuses under the `always` policy and records as `approvedBy` when the policy is `follow-thread`.
6. **The request is checked before it runs.** Intake refuses a request over 128 KiB or one whose SHA-256 does not match the hash in the payload, and the request reader refuses a path that is not a regular file.
7. **Read-only agents fail safe.** `readOnlyModes` is empty until S3 is recorded, so every read-only agent starts in `approval-required`. When S3 lands it is one table entry per provider.
8. **Stopping is explicit.** A run that ends on a limit calls `T3.stop`, because a returned `{status: "stopped"}` would be recorded as completed.

## Risks

| Risk                                                 | Mitigation                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| A behaviour regression against Full Team             | The parity suite compares both engines on the same scripts                     |
| A held step that should have retried, or the reverse | The retry set is one list in `orchestra.ts`; each entry has a test             |
| A request edited after the call message              | Intake compares the hash before any agent starts                               |
| An approval taken from an agent                      | Only `fromApp` answers count, and a thread-mode mark is refused under `always` |
