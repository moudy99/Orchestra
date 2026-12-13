# Cross-artifact review · 051-configure-project

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | ProjectSettings.revision | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for different project, same provider. Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

**Scope review** — No account provisioning, plain-text secrets or new retention defaults. **Boundary review** — Per-project preferences prevent an approved provider for one repository from automatically receiving another project’s context.

**Coverage** — Five requirements have task and verification links. Compare A13, A17, A20, A22 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A required provider disappears or access is revoked during an active run. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
