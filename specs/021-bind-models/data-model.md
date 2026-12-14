# 021 · Data and invariants

[Contract](contracts/behavior.md) · [Plan](plan.md)

- **Budget** groups visits and active intervals by project and run. Charge each new visit once, including interviews and repeats. Count distinct attempts separately. Close active intervals for human waits. Union elapsed milliseconds per visit and run. Starter limits are 100 visits, 30 and 240 minutes.
- **Binding** identifies project, role revision, assignment, system channel, prompt digest, ordered skill digests, instance, model, options, tools and grant. Only approved versioned AGENT.md, SYSTEM.md and scoped skill bodies supply instructions.
- **Fallback** retains assignment, logical effect key, attempt IDs, approved input digests, prior pairs and refusal reasons. Only a proven quota or rate-limit refusal without an outstanding effect permits an unused compatible destination.

Use stable IDs. The trusted owner scopes all reads and records admission and attempt changes atomically. Keep minimal evidence, reject unknown variants, and version records at the future storage boundary.
