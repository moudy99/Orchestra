# Documentation and handoff rules

## Every step leaves evidence

Before beginning a step, locate its ID in the current spec's tasks and read the acceptance criterion. Record an entry in the feature's `progress.md` when the step finishes or becomes blocked. Capture date, task, changed behavior, files, verification result and next action. Do not log a private conversation or token.

```text
2026-12-12 | T004 | Reject stale test reports | src/domain/decisions.ts
Evidence: npm test, stale-head case passed | Next: T005 exercise reconnect
```

- Check off a task only after its criterion is verified. Record “blocked” for missing host access and “simulated” for fixture evidence.
- Update the reference affected by the change in the same commit. Keep one source of truth. Diagrams must match executable edges.
- Every new page in docs belongs in [the index](README.md). Add each feature to [the register](../specs/README.md). Make its spec link to plan, tasks, progress and research.
- Record decisions with context, options, choice, consequences, test and rollback. Link substantial decisions from the index.
- End a session by updating [the handoff](HANDOFF.md) with branch, verified state, blockers and next action. Keep history in the spec log. Run `npm run check`.
- Runtime reports belong in a user's local run directory outside Git.

Start at docs/README.md, then the canonical page. For pending work check its branch and progress log. Search by task or requirement ID. If a document contradicts a test, verify the intended behavior and reconcile both before closing the task.
