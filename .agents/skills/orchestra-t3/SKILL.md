---
name: orchestra-t3
description: Assess or implement Orchestra integration with the T3 Code composer, provider options, thread events, custom frontends or installation lifecycle.
---

Start with docs/FULL_PLAN.md and consult specs/001-t3-integration/research.md on its feature branch. Compare the actual desktop version to its release tag. Check the host source and document exact extension surface, version and permission requirements.

- Test ordinary chat before and after enabling Orchestra on a disposable profile. Use synthetic events or a mock local provider first.
- Separate the stock composer button, a provider picker and a trusted custom frontend in all results. Only a new button in the bundled UI with no extra steps meets the original target.
- Preserve the bundled frontend and updater. Never inject code, rewrite application archives, silently alter trust settings or repurpose an existing provider. A custom frontend needs an explicit user decision.
- For model display, key events by run, step, attempt, thread and provider. Validate out-of-order deliveries, reconnects and two testers at once.
- Record observed behavior, host tag, undo steps and unsupported cases in the compatibility record. A source inspection alone cannot mark a live test passed.
