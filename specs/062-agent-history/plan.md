# Design · Every agent stays in the thread

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- T3 Code 0.1.16 keeps a subagent card out of a turn fold only while it runs: `liveSubagentCardEntryIds` in `apps/web/src/components/chat/MessagesTimeline.logic.ts`. Its result also keeps cards out of a superseded attempt's fold.
- `extension/interface/orchestra/logic.ts` · `isOrchestraAgentCard`: a subagent whose title ends in ` · ` and a step id, and whose prompt names a run folder or was omitted by T3's server (`promptOmitted`, set when a settled subagent with a title and a result or progress is sent compacted, or when a long prompt is cut to a preview).
- `extension/interface/patches.mjs` · P14a imports `isOrchestraAgentCard` from `../orchestra/logic`, which has no imports of its own. P14 replaces the line that keeps a live batch so a batch is also kept when one of its cards is an Orchestra agent. A batch is the cards of one provider turn of one run.
- `tests/orchestra-ui-logic.test.ts` · titles, prompts and omitted prompts that count and that do not.
- `tests/interface-patches.test.ts` · the patched file has the import and the new rule once, and no longer the old rule. The real-checkout test applies every patch twice to the 0.1.16 source.
- `scripts/payload-sources.ts` · version 3.2.4.
