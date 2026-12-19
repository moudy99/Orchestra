# Spec · Continue the same team run

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a team owner, I want research to survive questions, delegation and interruptions. After stopping a T3 turn I can send a follow-up without repeating completed work.

- FR-001 The analyst records concise code locations, behavior and gaps. Revisions and planning reuse this evidence. The approved scope appears once and the implementer receives the plan. Review and test still verify the current change independently.
- FR-002 A thread going idle pauses its run. The next ordinary message with Orchestra enabled restores that thread's ticket, pending question or agents, bindings and budget. Explicit stop, a terminal result, designer commands and ordinary chat with Orchestra off keep their meanings.
- FR-003 Recovery reconciles pending children against their original parent, task and model. Completed peers remain settled. Unknown dispatches and uncertain writes cannot cause an automatic second writer.
- FR-004 The menu and history distinguish paused, working and finished. Late idle commands cannot pause newer work. Avoid redundant file writes and polling.
- FR-005 The released installer accepts T3 by the interfaces it provides. A new T3 version alone must not require an Orchestra release or a rebuild of the selected button. Keep explicit version lists on older manifests and diagnose missing interfaces or an incomplete desktop update.

## Acceptance

1. Give an analyst an answer, resume at planning and find the same source evidence and one copy of the final scope in the planner task. Verify with a long fixture.
2. Interrupt a parallel group after one result. Recover a completed child and continue only outstanding work. Repeat the interruption and check that the original ticket and earlier answers survive.
3. Resume immediately, after the idle grace period, and after reload. A different thread, explicit stop, wrong child or unknown journal never restarts work. Waiting for a user never supplies a decision.
4. Check the CLI bundle, source patches, run projections and offline suite. Separate observations on disposable data from live host behavior.

5. Verify ordinary chat and a live handoff on T3 Code 0.1.17. Test a future version with working thread inspection and a host without it. Report the selected frontend separately. Keep working selections across updates and offer a tested source fallback if the current UI source cannot be patched.

Preserve trust, publishing, role permissions and the fallback workflow. A model can still choose to inspect more code. A lost provider session may require human reconciliation.
