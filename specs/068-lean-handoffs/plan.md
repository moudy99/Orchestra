# Design · Lean handoffs between agents

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

`portInputs` in `src/adapters/t3/kinds/common.ts` generalizes the design step's rule. For every kind except `requirements` and `parallel-tests`, which do not send the approved text, an approved requirements report with no open questions is dropped. A `change` step gets `Earlier code observations` in its place. A `change` step reads a wired `task` report without its findings when all of them are pending, because `Accepted issues to correct` carries them.

`task` records the head it reviewed. When findings are pending in a Git run and the same role raised them at an earlier head, it passes that head and the current head as `Commits since the earlier findings` and adds the recheck instruction. Continuing the reviewer's thread was rejected: the conductor starts a new subagent for a continued step, so it would save nothing and would lose model fallback.

`extension/designer.md` gains a short list of lean design rules. The installer strips escape codes from T3 CLI output with `util.stripVTControlCharacters`. The release is 3.5.1, with no template change and no library re-seed.
