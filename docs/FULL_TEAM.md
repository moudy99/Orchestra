# Full Team workflow v1

[Catalog](../templates/catalog.json) selects [full-team.json](../templates/full-team.json) by default. The JSON contains the actual role instructions, required inputs, expected artifact, output description, model slots, permissions and next-step map. The running example replays synthetic decisions. Live agent calls, artifact writing and identity verification belong to later milestones.

## Team and handoffs

| Step | Role | What the next step receives |
| --- | --- | --- |
| Interview | Requirements Analyst | Versioned requirements with numbered criteria, exclusions and open questions |
| Confirm | User | Explicit approval bound to the draft, or feedback for another interview |
| Plan | Planner | Detailed plan, affected files, risks, rollback, verification and accepted IDs |
| Implement | Implementer | Base and new commit, changed scope, commands, results and remaining risks |
| Review | Code Reviewer | Evidence per finding, file locations, prior fixes and reviewed head |
| Score | Staff Engineer | Decision and rationale for every review ID. Only scores above 5 block |
| Test | Functional, UI and UX, Regression | One independent report per assigned tester against the same commit |
| Validate | Staff Engineer | One validity decision per distinct bug ID. Every valid bug blocks |
| Report | Final Reporter | Delivered scope, evidence, commits, accepted advisory issues, rejected bugs and remaining limitations |

Staff is one reusable role with two distinct step IDs. Roles are product definitions. Developer skills in `.agents` and `.claude` help people build Orchestra and are never run as product prompts by default.

## Decision rules

- The interview repeats until the user confirms the current draft. Never infer confirmation from silence, approval of a different revision or model output.
- Scoring uses a 0–10 scale. A 5 can be recorded as advisory, 5.1 goes to planning. In a mixed batch pass only accepted IDs to the planner. Preserve every original decision for the report.
- After implementation, require a fresh commit and review. A QA fix always goes through the same review process. An earlier pass cannot cover new changes.
- Wait for every configured tester. A tester may report complete coverage with defects. Here `passedCoverage` means it completed the required checks. A missing, blocked, duplicate or stale report cannot establish success.
- Combine identical bug IDs before validation. The staff engineer must account for each ID exactly once. A valid bug has no severity exemption. If evidence is inconclusive, pause for evidence. Never coerce an unknown verdict to false.
- The final reporter can summarize a successful run only after both gates pass for the latest head. The simulator checks publication of a final report event, not the actual contents of a file. Publication here means saving a local artifact.

## Limits in the starter template

| Limit | Value | On exhaustion |
| --- | ---: | --- |
| Review correction rounds | 3 | Pause before another review correction |
| QA correction rounds | 3 | Pause before another bug correction |
| All correction rounds | 5 | Pause whichever branch asks next |
| Corrections per stable ID | 2 | Escalate the unresolved item |
| Steps per run | 100 | Stop an unbounded path, including repeated interview cycles |
| Step / total elapsed minutes | 30 / 240 | Pause on overrun |

These are initial defaults. A round can address multiple accepted IDs. Budgets are cumulative, not reset by the other branch. The offline example consumes durations supplied by events. The live engine must also wake on a deadline with no event and distinguish idle human waits from active compute.

## Configure a team

Edit the [role library](../templates/full-team/README.md) and [authoring manifest](../templates/full-team/workflow.json). Run `npm run team:build` and review the generated JSON. Keep its v1 built-in routes intact. Rename display names, edit instructions and bind a role to an available slot. To add a tester, create a unique agent with isolated-test permissions, report filename and instructions. Add its ID once to the test step. A later generic workflow spec will cover arbitrary graphs.

Model slots start as null. Example local bindings using illustrative IDs are shown below. Resolve IDs from the selected host and never store credentials in the template.

```json
{
  "reasoning": {"provider":"local-provider-a","model":"planner-model"},
  "coding": {"provider":"local-provider-b","model":"implementation-model"},
  "testing": {"provider":"local-provider-a","model":"tester-model"},
  "alternate": {"provider":"local-provider-c","model":"backup-model"}
}
```

Model selection is per agent with ordered alternate slots. A classified quota or rate-limit failure may advance to a different provider/model pair after reconciling side effects. Permission denials, cancellation, uncertain writes, missing primary bindings or exhausted options require intervention. The current selector is unit-tested independently. No credentials or live models are loaded.

## Runtime evidence contract for implementation

Write immutable artifacts under a local run folder with a subfolder for step, round and attempt. Save Markdown for people and structured JSON for transitions. A live handoff needs the run ID, template version, step, attempt, parent artifact digests, draft digest, base and head SHA where applicable, requested and actual model, timestamps, decision IDs, evidence and status. Model text cannot move the cursor on its own. Keep report paths relative, reject traversal, strip secrets and use atomic writes.

The current fixture deliberately uses short synthetic heads and a minimal event shape. See [example inputs](../scripts/example.ts), [strict event decoding](../src/adapters/events.ts) and [tests](../tests/full-team.test.ts).
