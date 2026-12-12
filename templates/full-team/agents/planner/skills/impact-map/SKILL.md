---
name: impact-map
description: Trace the smallest change as the Planner in Orchestra Full Team.
---

# Trace the smallest change

Trace each acceptance criterion through entrypoint, use case, domain rule and adapter. Note the exact existing behavior to preserve. List affected storage, accessibility and concurrency boundaries only where relevant. Sequence changes so every intermediate state is testable.

## Example

AC-02 reaches local storage through the save-draft use case. The domain owns identity, the adapter owns durable bytes.
