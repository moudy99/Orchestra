# Cross-artifact review · 019-validate-defects

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope      | Requirement     | Implementation | Verification          |
| ---------- | --------------- | -------------- | --------------------- |
| US1        | FR-001          | T004           | T003, SC-001          |
| US1        | FR-002          | T005           | T003 and T008, SC-001 |
| US2        | FR-003          | T007           | T006, SC-002          |
| Both       | FR-004          | T007           | T008, SC-003          |
| US3        | FR-005          | T010           | T009, SC-004          |
| Field rule | Defect.decision | T004 and T005  | T003 and T006         |

**Second review** — Added an independent test for reproduction lineage. Compare matching titles on different criteria and two titles for one verified reproduction. Retain all three original references and the correct number of canonical issues.

**Scope review** — No new severity threshold for defects and no implicit human override. **Boundary review** — Matching titles alone would combine unrelated defects. Keeping raw occurrences permits later adjudication without erasing prior decisions.

**Coverage** — Five requirements have task and verification links. Compare A11, A12 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — Two possible matches disagree or a defect has no decision. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
