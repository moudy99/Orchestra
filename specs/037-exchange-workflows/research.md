# Decisions · Import and export a portable team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A self-contained document can be verified before any file access. Provider labels can travel while local authorization cannot.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a package has an unknown version, redirected asset or hidden grant. Choose the explicit PortableTeam boundary and prove that the invalid field is identified and no existing workflow changes. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

036-manage-library. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11a and A17, A18, A19. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No automatic installation of tools, skills from remote URLs or automatic publication.
