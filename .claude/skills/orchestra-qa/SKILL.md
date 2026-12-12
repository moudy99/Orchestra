---
name: orchestra-qa
description: Exercise the Orchestra composer, builder, live workflow, history and recovery with a local fixture or approved disposable host profile.
---

Use the spec acceptance scenarios. Record the build, tag, selected template revision and starting state. Use a synthetic two-model run and one failed tester before invoking real models.

- Toggle off and on, switch flows, navigate back, refresh mid-run, resize and operate via keyboard. Check draft retention, disabled controls, long agent names, unsaved edits and duplicate submissions.
- Compare the visible active model and attempt to the ledger, including concurrent testers and a fallback. Ensure history remains bound to the original workflow version after editing.
- Test missing coverage, canceled work, retry exhaustion, out-of-order results and relaunch. A blocked tester must never turn green.
- Record expected and observed results by criterion, with redacted evidence. Mark tests blocked if no host is available. Never describe simulated checks as end-to-end results.
