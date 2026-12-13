# Cross-artifact review · 011-scope-handoffs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope      | Requirement         | Implementation | Verification          |
| ---------- | ------------------- | -------------- | --------------------- |
| US1        | FR-001              | T004           | T003, SC-001          |
| US1        | FR-002              | T005           | T003 and T008, SC-001 |
| US2        | FR-003              | T007           | T006, SC-002          |
| Both       | FR-004              | T007           | T008, SC-003          |
| US3        | FR-005              | T010           | T009, SC-004          |
| Field rule | Handoff.artifactIds | T004 and T005  | T003 and T006         |

**Second review** — Added an independent test for revoked access. Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.

**Scope review** — No ambient repository access, provider dispatch or permission expansion. **Boundary review** — A role-specific manifest bounds disclosure. Passing the whole transcript could leak unrelated project context to an alternate model.

**Coverage** — Five requirements have task and verification links. Compare A06, A16, A17 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A permitted filename points outside the run or the parent digest changed. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
