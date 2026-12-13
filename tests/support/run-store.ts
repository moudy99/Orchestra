import type {
  Run,
  RunEvent,
  RunIntent,
  StartReceipt,
  StartTransaction,
} from "../../src/application/start.ts";
import { deepFreeze } from "../../src/application/start.ts";
import type {
  Journal,
  JournalEvent,
  RunState,
  TransitionReceipt,
} from "../../src/application/ports/journal.ts";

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

type JournalState = {
  runs: Map<string, RunState>;
  events: { key: string; event: JournalEvent }[];
  receipts: TransitionReceipt[];
};
export type FailurePoint = "state" | "events" | "receipt";

export function journalStore() {
  let state: JournalState = { runs: new Map(), events: [], receipts: [] };
  let failAt: FailurePoint | undefined;
  let gate: Promise<void> | undefined;
  const key = (projectId: string, runId: string) => projectId + "/" + runId;
  const journal: Journal = {
    read: async (p, id) => state.runs.get(key(p, id)),
    events: async (p, id) => state.events.filter((e) => e.key === key(p, id)).map((e) => e.event),
    receipt: async (p, a, k) =>
      state.receipts.find((r) => r.projectId === p && r.actorId === a && r.requestKey === k),
    commit: async (expected, next, events, receipt) => {
      const draft: JournalState = {
        runs: new Map(state.runs),
        events: [...state.events],
        receipts: [...state.receipts],
      };
      const step = async (point: FailurePoint, write: () => void) => {
        await (gate ?? Promise.resolve());
        if (failAt === point) {
          failAt = undefined;
          throw new Error("write failed at " + point);
        }
        write();
      };
      if (receipt.runId !== next.runId || events.some((e) => e.runId !== next.runId))
        throw new Error("events and receipt must belong to the committed run");
      await step("state", () => draft.runs.set(key(next.projectId, next.runId), next));
      await step("events", () =>
        draft.events.push(
          ...events.map((event) => ({ key: key(next.projectId, next.runId), event })),
        ),
      );
      await step("receipt", () => draft.receipts.push(receipt));
      if (state.runs.get(key(next.projectId, next.runId))?.version !== expected)
        return "version-conflict";
      state = draft;
      return "committed";
    },
  };
  return {
    journal,
    seed: (run: RunState, events: JournalEvent[]) => {
      state.runs.set(key(run.projectId, run.runId), run);
      state.events.push(...events.map((event) => ({ key: key(run.projectId, run.runId), event })));
    },
    failAt: (point: FailurePoint) => void (failAt = point),
    hold: () => {
      let release = (): void => undefined;
      gate = new Promise<void>((resolve) => (release = resolve));
      return () => {
        gate = undefined;
        release();
      };
    },
    snapshot: () => structuredClone({ ...state, runs: [...state.runs.values()] }),
  };
}
