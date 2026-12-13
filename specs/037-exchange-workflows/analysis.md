# Cross-artifact review · 037-exchange-workflows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | PortableTeam.assets | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for portability without authority. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

**Scope review** — No automatic installation of tools, skills from remote URLs or automatic publication. **Boundary review** — A self-contained document can be verified before any file access. Provider labels can travel while local authorization cannot.

**Coverage** — Five requirements have task and verification links. Compare A17, A18, A19 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A package has an unknown version, redirected asset or hidden grant. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
