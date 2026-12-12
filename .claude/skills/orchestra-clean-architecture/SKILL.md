---
name: orchestra-clean-architecture
description: Choose a layer, simplify complex Orchestra code or review dependency direction before adding a new abstraction.
---

Use docs/ARCHITECTURE.md. Start from one requirement and trace the path from the entrypoint to the rule. Write a small failing example before changing working logic.

- A rule that only needs approved data goes in src/domain. A sequence of operations goes in src/application. Decode an unknown payload in src/adapters. Bind concrete collaborators at the edge.
- Pass plain values and functions. Add a port only when a use case really calls an external capability. Keep policy out of React, Zod transforms, host scripts and storage callbacks.
- Replace nested state changes with named decisions and explicit failure returns. Prefer a single straightforward implementation over a hierarchy, service locator or speculative plugin framework.
- Run npm run check. When introducing a new layer, update the dependency test and document its allowed imports with a concrete example.
