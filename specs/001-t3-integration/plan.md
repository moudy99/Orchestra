# Plan · T3 integration feasibility

## Boundaries

Use the existing strict TypeScript stack and a disposable Windows environment. Keep source notes in research.md. Local probes and sanitized fixtures should live under `tests/fixtures/t3` or `scripts/probes` when implemented. Keep real logs, profiles and credentials outside Git. The offline Full Team replay establishes domain expectations only.

## Experiment

1. Record the installed desktop and server builds without changing them. Resolve exact Git tags. Review the desktop menu, composer controls, provider options and registration API on each candidate version.
2. Capture a clean startup baseline. Record the native chat behavior, selected frontend, configured providers, files touched and update channel without exporting secrets.
3. Look for a documented native contribution path. Try a minimal supported example on a disposable profile only if one exists. Record a negative result without patching the host if none exists.
4. Separately test a mock ACP provider advertising a saved workflow choice and a slash command, if supported. Record activation steps and whether options appear only under the provider. Use a separate authorized profile for any trusted frontend comparison.
5. Exercise a two-role mock handoff with explicit model labels. Compare thread identity, terminal state, retries, cancellation and resume. Preserve ordered, synthetic fixtures.
6. Run removal, restart and version mismatch scenarios. Compare baseline. Select a supported route, or mark the product decision blocked. Consult the owner before substituting another activation experience.

## Constitution review

Preserve host files and updates. Keep user consent real. Use one execution owner. Validate evidence before calling a feature supported. No production provider calls or installer are needed for this investigation. Use the domain tests as regression checks and record host results separately.

## Deliverables

Update research.md with evidence for each FR, add repeatable fixtures where supported, capture a decision in docs/ARCHITECTURE.md and update docs/HANDOFF.md. A new spec owns implementation after the compatibility decision.
