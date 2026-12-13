# Cross-artifact review · 042-capture-request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Submission.draftGeneration | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for composition keys. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

**Scope review** — No changes to ordinary T3 input handling while off and no implicit cancellation when changing mode. **Boundary review** — An optimistic clear loses a user draft when dispatch fails. Clearing by matching receipt protects text written after Send.

**Coverage** — Five requirements have task and verification links. Compare A01, A07, A20 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A model is unavailable or the user switches threads during preflight. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
