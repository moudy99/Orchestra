# Implementation plan · Full Team

Use a checked-in source manifest and role-specific Markdown. Resolve each agent and each listed skill by validated ID underneath the fixed team folder. Read plain text only. Require a nonempty human-readable definition. Compose the system prompt and assigned skill bodies in declaration order. Preserve the strict existing v1 schema by materializing everything in the existing systemPrompt field. Keep metadata, access and model selection structured. Never execute scripts from the template.

Keep file reads and build operations outside the domain. Check paths against the real root, validate nonempty content and reuse parseTeam before writing. Compare the portable artifact byte-for-byte in CI. Include valid, unbound, duplicate, bad path, missing-file and role isolation fixtures.

The source library and generated JSON ship together. Each authoring change runs npm run team:build and the existing check suite. Revert the library commit as a unit to restore the original inline-only template. Live execution will later pin a digest per run and enforce host permissions independently.
