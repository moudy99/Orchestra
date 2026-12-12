---
name: orchestra-readable-code
description: Simplify a working Orchestra change, reduce nesting or organize files for readability without altering behavior.
---

Begin with a failing or characterization test. Give each file one reason to change. Name functions after decisions or operations, keep data close to its single owner and use early returns for invalid cases.

Prefer explicit event variants to boolean flags. Split long code when the pieces have useful names. Avoid unrelated formatting, abstractions for imaginary hosts, untyped casts, hidden mutation and pass-through wrappers. Preserve errors, ordering and recovery semantics. Re-run the same tests and compare the demo trace.
