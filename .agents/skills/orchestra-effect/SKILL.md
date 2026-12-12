---
name: orchestra-effect
description: Build or review a T3 Labs workflow adapter using T3's Effect-based TypeScript API, durable agent calls, typed results and replay.
---

Check T3's workflow skill for the exact supported tag. Keep generated T3 workflow code separate from Orchestra domain modules. Start with two mock steps and a typed handoff before adding providers.

Use the host's provided globals and tagged workflow definitions. Journal each side effect in an appropriate step. Include round, role and attempt in step keys. Never derive replay decisions from wall-clock reads or random values outside a recorded effect. Preserve old workflow versions for active runs.

Bind each new model to a new agent thread where required. Check agent.try failure semantics before mapping errors. Do not retry unknown write outcomes. Reconcile commits first. Isolate testing workspaces and join by head revision. Test crash recovery without duplicate writes, cancel and resume. Keep one retry owner.
