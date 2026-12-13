# Cross-artifact review · 056-qualify-release

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | Qualification.caseResults | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for version-specific verdicts. Replace only the server build, then only the candidate digest. Verify neither variation inherits a prior pass and no distribution action occurs.

**Scope review** — This feature prepares a decision. It does not publish binaries, create a release or authorize paid activity. **Boundary review** — An offline simulation establishes logic only. A release verdict requires direct observations of installation, agent identity, controlled writes and removal on every claimed pairing.

**Coverage** — Five requirements have task and verification links. Compare A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A required case lacks evidence or a destructive regression appears. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
