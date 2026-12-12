---
name: orchestra-typescript
description: Implement strict TypeScript, Node.js modules, Zod boundary validation and Node test fixtures for Orchestra.
---

Read package.json and tsconfig.json for the pinned versions. Use ESM with explicit .ts imports. Node executes the sources directly. Keep syntax erasable and use import type for types.

Decode unknown external input in src/adapters with strict schemas. Convert to small discriminated unions owned by the inner layers. Require exact issue ID coverage and check revision identity separately from schema validity. Use explicit outcomes for expected failures. Let unexpected programmer errors surface.

Exercise the public entrypoint with node:test and strict assertions. Include invalid input, a boundary and a valid example. Avoid network fixtures and shared mutable data. Use npm run format, npm run check and npm run demo.
