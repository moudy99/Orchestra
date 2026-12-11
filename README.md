# Orchestra

**Your AI engineering team, working together.**

Orchestra is a T3 Code–first project for coordinating specialist coding agents. Describe a feature, confirm the requirements and follow the work from planning to a reviewed and tested commit.

> **Early development** · This first snapshot defines the [Full Team workflow](templates/full-team.json). Desktop integration and an installer are planned. The original T3 composer button still needs a compatibility proof.

## Full Team

```mermaid
flowchart LR
  A[Interview] --> B{User approves?}
  B -- Revise --> A
  B -- Yes --> C[Plan]
  C --> D[Implement] --> E[Review] --> F{Any score above 5?}
  F -- Yes --> C
  F -- No --> G[Parallel testers] --> H{Valid bugs?}
  H -- Yes --> C
  H -- No --> I[Final report]
```

The staff engineer evaluates each finding. Every correction goes through fresh review and testing. A budget limit pauses the run for a human decision. Users can assign a model and ordered fallbacks per agent. The template ships with unbound model slots so no account or credentials are included.

## Principles

- Preserve the official host installation and its updates.
- Keep agent instructions, decisions and handoffs explicit.
- Require current evidence before marking work complete.
- Use Clean Architecture with simple, independently testable rules.
