import type { GroupDeps, GroupTransaction } from "../../src/application/join-tests.ts";
import type { Intent } from "../../src/application/ports/journal.ts";
import type { TestGroup } from "../../src/domain/test-group.ts";

type Rows = { groups: Map<string, TestGroup>; intents: { projectId: string; intent: Intent }[] };

export function groupStore() {
  let rows: Rows = { groups: new Map(), intents: [] };
  let lock: Promise<unknown> = Promise.resolve();
  let crashAfterCommit = false;
  const key = (projectId: string, groupId: string) => projectId + "/" + groupId;
  const deps: GroupDeps = {
    transact: (work) => {
      const run = lock.then(async () => {
        const crash = crashAfterCommit;
        crashAfterCommit = false;
        const draft: Rows = { groups: new Map(rows.groups), intents: [...rows.intents] };
        const tx: GroupTransaction = {
          group: (p, id) => draft.groups.get(key(p, id)),
          save: (p, group) => void draft.groups.set(key(p, group.groupId), group),
          enqueue: (projectId, intent) => void draft.intents.push({ projectId, intent }),
        };
        await Promise.resolve();
        const result = await work(tx);
        rows = draft;
        if (crash) {
          throw new Error("restart before notification");
        }
        return result;
      });
      lock = run.catch(() => undefined);
      return run;
    },
  };
  return {
    deps,
    seed: (projectId: string, group: TestGroup) =>
      void rows.groups.set(key(projectId, group.groupId), group),
    group: (projectId: string, groupId: string) => rows.groups.get(key(projectId, groupId)),
    intents: (projectId: string) =>
      rows.intents.filter((i) => i.projectId === projectId).map((i) => i.intent),
    crashAfterCommit: () => void (crashAfterCommit = true),
  };
}
