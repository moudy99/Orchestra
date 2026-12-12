---
name: orchestra-zod
description: Change Orchestra's Zod adapters for JSON templates, reports or provider events.
---

Use src/adapters as the boundary. Decode unknown values with strict schemas and a discriminator. Reject missing evidence and unsupported versions. Bound identifiers and file references. Preserve the failing field path when surfacing errors.

Map to a plain domain type without leaking Zod into application code. A parsed value still needs policy checks for authority, revision and coverage. Add malformed, extra-key and semantic mismatch cases. Verify npm run check.
