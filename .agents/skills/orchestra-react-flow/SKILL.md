---
name: orchestra-react-flow
description: Plan or implement the future React Flow team designer, graph validation, edge editing and accessible workflow navigation.
---

Read the authoring contract in docs/FULL_PLAN.md. Check the React Flow version in the active frontend before choosing APIs. Keep node positions, viewport, selection and transient drag state outside the executable graph.

Validate stable IDs, edge labels, reachable joins and bounded repeat nodes on save. Never infer execution order from coordinates. Provide keyboard editing and a synchronized list view. Test a split, merge, missing edge, duplicate role name, undo and save/reopen. The existing v1 example has fixed gates and must not be loosened to fake generic authoring.
