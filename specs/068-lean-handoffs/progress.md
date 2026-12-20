# Evidence · Lean handoffs between agents

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at d353dd1 (3.5.0). A scripted Dev Squad run with one correction showed the plan twice in the implementer's and the reporter's briefs, the finding twice in the fix brief and a recheck with no pointer to the fix. Its briefs totalled 30,019 characters with a 2,000-character plan. After the change they total 25,199 (a 1,950-character plan, a 1,020-character code map and one finding), about 15 percent less. The saving grows with the plan because two copies of it are gone. An install capture with `FORCE_COLOR=1` failed with "The T3 Code version could not be read" because the escape code joined the version.

## T001 to T004 · Offline

`tests/dev-squad.test.ts` counts the plan, the code map and the finding in each brief and checks the recheck range and instruction. It fails on 3.5.0. The `doctor` test in `tests/npm-installer.test.ts` adds a stub that colors its version only when `FORCE_COLOR` is set. It fails without the installer change.

## Review

A local review subagent found nothing blocking. It found that the recheck range used the last two commits even when another gate raised the findings, so a different reviewer arriving after a fix would have looked only at the fix. The range now starts at the head that the same role saw when it raised the pending findings, and a test gives the recheck to another role. Findings are stripped from a wired `task` report only when all of them are pending. Two designer rules contradicted the engine: testers are `isolated-test`, and the implementer and testers need the wired requirements report. The installer now strips escape codes from all T3 CLI output instead of clearing `FORCE_COLOR`, which also covers other ways of forcing color.

## T005 · Live

2026-12-20 · Authorized run on the owner's T3 Code 0.1.17. Backed up both button folders, the library and the version pointer, installed 3.5.1 from npm with `install --yes`, which rebuilt the button for 0.1.17, and copied it into the trusted folder with `index.html` last. Doctor showed 3.5.1 registered and the selected button on 3.5.1.

The first Dev Squad run on a disposable Git project completed plan, approval, one commit, a clean review and the report in three minutes. It did not reach the fix round, because the request asked the reviewer for a finding and the reviewer sees only the approved plan. The second run put a deferred acceptance criterion in the plan. Gus reported it, Jesse added one commit, and the recheck brief named exactly that commit range with the recheck instruction. Gus passed it and the run completed in about six minutes with four passing tests. Every brief after approval carried the plan once, only Jesse's carried the code map, and the fix brief carried the finding once. The report writer noted that the correction record said `fixes: 0`, which spec 069 fixes.
