# Cross-artifact review · 049-export-evidence

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Scope | Requirement | Implementation | Verification |
| --- | --- | --- | --- |
| US1 | FR-001 | T004 | T003, SC-001 |
| US1 | FR-002 | T005 | T003 and T008, SC-001 |
| US2 | FR-003 | T007 | T006, SC-002 |
| Both | FR-004 | T007 | T008, SC-003 |
| US3 | FR-005 | T010 | T009, SC-004 |
| Field rule | ExportPreview.manifestDigest | T004 and T005 | T003 and T006 |

**Second review** — Added an independent test for export collision. Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

**Scope review** — No upload, email, external sharing or automated publication. **Boundary review** — A preview bound to exact bytes prevents an approved list from silently changing between review and export.

**Coverage** — Five requirements have task and verification links. Compare A17, A23 to [quickstart](quickstart.md). An upstream acceptance case can span several PRs. No implementation, host or release outcome is certified by this review.

**Residual risk** — A selected report changes after preview or I cancel. Reassess US2 after rebasing and before implementation. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.
