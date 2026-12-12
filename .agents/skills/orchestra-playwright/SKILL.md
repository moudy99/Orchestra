---
name: orchestra-playwright
description: Design Playwright tests for Orchestra integration, workflow editing, live monitoring and recovery on an approved test surface.
---

Use the application entrypoint approved in the active spec. Run against a local test build or mock host and a disposable profile. Never attach to someone's signed-in desktop by default.

Prefer role and label locators, web-first assertions and explicit event fixtures. Wait for a visible state or known event sequence. Avoid sleeps. Isolate runs and fix the viewport, input mode and fixture revision per case.

Cover keyboard activation, template creation, stale confirmations, double submit, streaming model switches, multiple testers, refresh and history restoration. Verify the ledger and UI agree. Keep traces local, scrub secrets and record host-only gaps in docs/HANDOFF.md. A browser test cannot establish desktop installer compatibility.
