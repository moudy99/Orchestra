# Cross-artifact review · 031-records-and-install

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T024, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| US3 | FR-004 | T009 | T008, SC-003 |
| US4 | FR-005 | T011 | T010, SC-004 |
| US4 | FR-006 | T012 | T010 and T024, SC-004 |
| US5 | FR-007 | T014 | T013, SC-005 |
| US6 | FR-008 | T016 | T015, SC-006 |
| US7 | FR-009 | T018 | T017, SC-007 |
| US7 | FR-010 | T019 | T017 and T024, SC-007 |
| US8 | FR-011 | T021 | T020, SC-008 |
| US9 | FR-012 | T023 | T022, SC-009 |
| All reopened | FR-013 | T007, T014 and T021 | T024, SC-010 |
| Field rule | ExportPreview.manifestDigest | T004 and T005 | T003 and T006 |
| Field rule | RemovalIntent.exclusiveIds | T011 and T012 | T010 and T013 |
| Field rule | PackageManifest.ownedPaths | T018 and T019 | T017 and T020 |

**Merge review** — The three archived features share one inspectability requirement (FR-013), one reopen check (SC-010, T024) and one acceptance file. Independent tests cover export collision (US3), cleanup interruption (US6) and interrupted registration (US9). Every story, scenario and exclusion is kept.

**Scope review** — The exclusions in the [spec](spec.md) apply. **Boundary review** — A byte-bound preview, a durable rechecked removal plan and an owned manifest, as recorded in [research](research.md).

**Coverage** — Thirteen requirements have task and verification links. Compare A01, A02, A16, A17, A23, A24, A25 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — The US2, US5 and US8 conflicts. Reassess them after rebasing and before implementation.
