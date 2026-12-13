# Cross-artifact review · 031-review-revisions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | ReviewRound.rechecks | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for earlier fix regression. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

**Scope review** — No GitHub actions, automatic merges or bypass of the review gate. **Boundary review** — A new commit can regress earlier fixes. A review of only the most recent patch cannot establish cumulative clearance.

**Coverage** — Five requirements have task and verification links. Compare A09, A12, A13 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The H2 reviewer omits the R1 recheck or replays H1 clearance. Reassess US2 after rebasing and before implementation. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.
