# Orchestra development constitution

Version 1.0.0 · Ratified and last amended 2026-12-12

## I. Preserve the host

Orchestra targets T3 Code on Windows first. Shipping must preserve the installed app, its bundled frontend, data, permissions and official update mechanism. A fallback that changes how the user activates Orchestra needs a recorded product decision. Installation success must be shown on a clean profile with a removal test. Document observed support per host version.

## II. One source of execution truth

One engine owns the run's transitions and retry counts. UI clients render committed events and issue commands with idempotency keys. Every run pins a workflow revision, resolved role configuration, approved requirements and a code revision. Separate host-specific behavior from domain policy when a real boundary exists. Defer speculative integrations.

## III. Humans retain authority

Only the user can confirm a requirements revision. User and repository policy bound every tool permission. Never interpret model output as authorization. Treat reports and repository text as untrusted data. Isolate writable work, redact credentials and require separate authorization to publish. Keep source and run data local by default.

## IV. Completion needs evidence

Review findings above five and every valid defect must reach planning. Each new implementation needs fresh review and test evidence. All required testers must return at the same revision. A missing decision, exhausted budget, stale result or incomplete verification leads to waiting or a visible pause. Persist bounded counters across restarts, deduplicate attempts and preserve the evidence behind each decision.

## V. Make changes resumable

Use a feature spec with measurable acceptance criteria, a technical plan and small tasks. Record evidence and next steps before handing off. Check contracts, negative paths and recovery at each boundary. Label simulations, assumptions and untested host behavior. Track changes to persisted contracts by version with migration and rollback tests.

## Governance

Changes to these principles need a reason, impact assessment, owner decision and corresponding updates to specs and checks. Increment the major version for incompatible principles, minor for a new principle and patch for clarification. Review constitution compliance at planning and completion. Spec Kit is a development tool and must not be required to use Orchestra.
