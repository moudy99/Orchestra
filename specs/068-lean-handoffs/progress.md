# Evidence · Lean handoffs between agents

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at d353dd1 (3.5.0). A scripted Dev Squad run with one correction showed the plan twice in the implementer's and the reporter's briefs, the finding twice in the fix brief and a recheck with no pointer to the fix. Its briefs totalled 30,019 characters with a 2,000-character plan. After the change they total 25,199 (a 1,950-character plan, a 1,020-character code map and one finding), about 15 percent less. The saving grows with the plan because two copies of it are gone. An install capture with `FORCE_COLOR=1` failed with "The T3 Code version could not be read" because the escape code joined the version.

## T001 to T004 · Offline

`tests/dev-squad.test.ts` counts the plan, the code map and the finding in each brief and checks the recheck range and instruction. It fails on 3.5.0. The `doctor` test in `tests/npm-installer.test.ts` adds a stub that colors its version only when `FORCE_COLOR` is set. It fails without the installer change.

## Review

A local review subagent found nothing blocking. It found that the recheck range used the last two commits even when another gate raised the findings, so a different reviewer arriving after a fix would have looked only at the fix. The range now starts at the head that the same role saw when it raised the pending findings, and a test gives the recheck to another role. Findings are stripped from a wired `task` report only when all of them are pending. Two designer rules contradicted the engine: testers are `isolated-test`, and the implementer and testers need the wired requirements report. The installer now strips escape codes from all T3 CLI output instead of clearing `FORCE_COLOR`, which also covers other ways of forcing color.
