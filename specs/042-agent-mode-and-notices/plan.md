# Design · Agent mode, main-thread notices and per-thread switch (2.0.1)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Engine

- `kinds/mode.ts`: a read-only role takes a provider override first, then the thread's mode, then `approval-required`.
- `kinds/common.ts` `consult`: for a read-only role with `host.state`, it journals `<label>-git-before` and `<label>-git-after`, and throws `Held` when they differ. Every read-only agent goes through `consult`. Testers (`isolated-test`) and the implementer do not, because they are allowed to write.
- `adapters/git/head.ts` `workingState`: a sha256 over `git status --porcelain=v2 --branch --untracked-files=all -z`, `git diff HEAD --binary`, and `git hash-object --stdin-paths` of the untracked files. Read-only: `GIT_OPTIONAL_LOCKS=0`, and no objects are written.
- The shim's host gains `state: workingState`. `setup-host.ts` accepts the 2.0.0 shim form, so the upgrade replaces it.

## Interface

- The composer passes `runtimeMode` into `orchestraSend`, and `buildCall` adds the mode line for the four known modes.
- `OrchestraRunNotices` moves from the ChatView footer (old P8) to the user message row of each call (new P8). It finds its run by the call's ticket. Only the latest stored call answers the scope question automatically.
- `agentWaits` reads T3's thread shells: a thread whose `workflowRun.runId` is this run and that has pending approvals or input. `AgentApproval` reads that thread's projection and answers with T3's own `respondToApproval` command, only for a `live` request.
- `useOrchestraEnabled(environmentId, threadOrDraftId)` stores the switch per thread.
- `OrchestraRuns` titles a run with its thread shell's title.
