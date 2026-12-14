# Progress · 034-npm-installer

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Each row says how the result was obtained: an offline test, a local package run or an observation on the owner's T3 Code 0.1.16.

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-15 | Decision | The owner approved the plan, chose npm only with the 1.0.0 executable kept on the Releases page, and chose publishing from GitHub Actions. |
| 2026-12-15 | T001–T003, T005–T007 | Implemented. Observed locally: `npm pack` gives five files, 51.3 kB packed. The packed package installed into a temporary folder ran `doctor`, `status` and `help` against the owner's T3 Code 0.1.16 without a terminal: every check passed, status showed the installed 1.0.0 and an unknown command exited with 2. Offline tests: 5 pass. |
| 2026-12-15 | Local review | A review subagent on a different model reported eight findings, all fixed: the build log is link-checked before it is opened (1), a log write error stops the build and settles once (2), the build gets no input stream (3), `doctor` checks the running server against the supported pairs as install does (4), unknown options such as the old `--status` are refused with exit 2 (5), `build-interface` prints the folder to trust after a successful build (6), the packed license carries the notices of the bundled MIT packages (7), and the README says npm is used once 1.1.0 is published (8). |
| 2026-12-15 | T004 | Observed on the owner's T3 Code 0.1.16: the packed package, installed into a temporary folder and run with `install --yes` without a terminal, passed every check, installed 1.1.0 over the installed 1.0.0, rebuilt the button into the same interface folder with its log in the `build` folder and exited 0. `status` then showed Orchestra 1.1.0 and the interface for 0.1.16, and T3's workflow file points to `versions/1.1.0`. This build preceded the review fixes, which change only the command line. The interactive terminal view needs a real terminal and has not been observed yet. Next: T008. |
