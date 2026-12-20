# Design · Count every correction round

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The domain counts `fixes` only when a repeat edge with a correction counter is taken, which enforces `totalFixes`. Dev Squad reaches its fix step by a forward edge, so the count stayed 0 and the report writer read "fixes: 0" after a real fix. The run memo gains `corrections`, which the `change` step increments when it succeeds with pending issues. `correctionRounds` returns the larger of the two, and `summarize` and the run result use it. The domain and its limits stay as they are.
