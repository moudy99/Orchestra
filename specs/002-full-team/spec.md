# 002 · Full Team role library

[Plan](plan.md) · [Tasks](tasks.md) · [Progress](progress.md) · [Team library](../../templates/full-team/README.md)

A team author can understand and change a specialist independently of the routing engine. A contributor can review the precise instructions given to the role. A consumer can load the same portable v1 JSON without a Markdown parser.

## User stories and acceptance

- **FR01 · Role ownership.** From the root README reach each of the nine specialists. Each has a Markdown definition, an independent system prompt and two initial scoped skills. The user approval gate stays human. The same staff role remains responsible for scoring and bug validation.
- **FR02 · Customization.** A workflow author can rename a role, assign model slots and ordered fallback choices, choose skills, and inspect handoffs and permissions in the authoring tree. Removing a skill binding removes its content from the compiled prompt. Role instructions never imply additional tool permissions.
- **FR03 · Portable output.** Regenerate the existing v1 document deterministically. No changes to approval, score threshold, tester join, correction limits, model fallback rules or public simulation API. A new checkout runs the example without credentials.
- **FR04 · Fail closed.** Reject invalid IDs, duplicate references, missing or empty role assets, out-of-root file references, unexpected role fields and stale output. A bad edit must not silently replace a good template.
- **FR05 · Maintenance.** Check role links, generated content, tests and skill consistency. Record verification after each task.

Live prompt delivery, host registration, model charges and real tool execution are outside this change. Runtime skills are plain instructions for the role. They are not contributor commands or autonomous file permissions.
