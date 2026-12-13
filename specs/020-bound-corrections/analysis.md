# Cross-artifact review · 020-bound-corrections

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| Field rule | Correction.canonicalIds | T004 and T005 | T003 and T006 |

**Scope review** — Elapsed-time and step accounting use a separate decision. Product budgets do not apply to GitHub review jobs. **Boundary review** — A shared counter prevents endless switching between QA and review. Separate canonical counters protect against repeated fixes under renamed titles.

**Coverage** — Four requirements have task and verification links. Compare A09, A11, A12 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A previously charged defect returns under an alias after restart. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
