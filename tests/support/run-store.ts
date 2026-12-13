import type {
  Run,
  RunEvent,
  RunIntent,
  StartReceipt,
  StartTransaction,
} from "../../src/application/start.ts";
import { deepFreeze } from "../../src/application/start.ts";

type State = {
  version: number;
  receipts: StartReceipt[];
  runs: Run[];
  events: RunEvent[];
  intents: RunIntent[];
};

export function runStore() {
  let state: State = { version: 0, receipts: [], runs: [], events: [], intents: [] };
  let failCommit = false;
  async function transact<T>(work: (tx: StartTransaction) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      if (attempt === 5) throw new Error("transaction contention");
      const base = state.version;
      const draft: State = structuredClone(state);
      draft.runs.forEach(deepFreeze);
      let wrote = false;
      const tx: StartTransaction = {
        receipt: (p, a, r) =>
          draft.receipts.find((x) => x.projectId === p && x.actorId === a && x.requestId === r),
        run: (p, id) => draft.runs.find((x) => x.projectId === p && x.runId === id),
        commit: (receipt, run, event, intent) => {
          if (failCommit) throw new Error("storage failure");
          wrote = true;
          draft.receipts.push(receipt);
          draft.runs.push(run);
          draft.events.push(event);
          draft.intents.push(intent);
        },
      };
      const result = await work(tx);
      if (!wrote) return result;
      await Promise.resolve();
      if (state.version !== base) continue;
      draft.version = base + 1;
      state = draft;
      return result;
    }
  }
  return {
    transact,
    state: () => state,
    failNextCommit: (value: boolean) => void (failCommit = value),
  };
}
