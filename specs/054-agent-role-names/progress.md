# Evidence · A designed agent shows its role (3.0, part 10)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001, T002 | Tests. `npm run check`: 775 tests, 0 fail. The saved `testing-orch` revision 1 on the owner's machine holds the names `Moudy`, `Moudy`, `Dola`, `Khaled` and `Rania`, which is what the menu showed. |
| 2026-12-16 | Review | A review subagent traced the new form of a name through the schema, `check`, the conductor and the run display and found no defect: a name is 1 to 4096 characters and agents are matched by role id only. Resolved: two agents with the same role and no person name could still share a name, so the instructions say that no two agents share a name; the edit rule did not say where a missing role title comes from; an agent card in the Orchestra window repeated the name on its second line, which is now shown only under a nickname; tests added for a two-word person name, a name without a space before the bracket and the three sentences of the instructions. Not changed: the labels for screen readers still read "Rename the" before the whole name. |
