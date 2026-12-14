import type { Intent } from "../../src/application/ports/journal.ts";
import type {
  RecordedRound,
  ReviewDeps,
  ReviewTransaction,
  ScoredFinding,
} from "../../src/application/review-revision.ts";

type Rows = {
  head: string;
  rounds: RecordedRound[];
  scores: Record<string, ScoredFinding[]>;
  intents: Intent[];
};

export function reviewRoute(baseline: string, head: string) {
  let rows: Rows = { head, rounds: [], scores: {}, intents: [] };
  let lock: Promise<unknown> = Promise.resolve();
  let crash = false;
  const ours = (projectId: string, runId: string) => projectId === "P1" && runId === "run";
  const deps: ReviewDeps = {
    transact: (work) => {
      const run = lock.then(async () => {
        const draft: Rows = structuredClone(rows);
        const tx: ReviewTransaction = {
          baseline: (p, r) => (ours(p, r) ? baseline : undefined),
          head: (p, r) => (ours(p, r) ? draft.head : undefined),
          rounds: (p, r) => (ours(p, r) ? draft.rounds : []),
          scores: (p, r, id) => (ours(p, r) ? draft.scores[id] : undefined),
          save: (_p, _r, recorded) => void draft.rounds.push(recorded),
          started: (p, r, at) => ours(p, r) && draft.intents.some((i) => i.id === "test:" + at),
          enqueue: (_p, intent) => void draft.intents.push(intent),
        };
        const result = await work(tx);
        rows = draft;
        if (crash) {
          crash = false;
          throw new Error("restart after commit");
        }
        return result;
      });
      lock = run.catch(() => undefined);
      return run;
    },
  };
  return {
    deps,
    rows: () => structuredClone(rows),
    commit: (next: string) => void (rows.head = next),
    score: (artifactId: string, required: Record<string, boolean>) =>
      void (rows.scores[artifactId] = Object.entries(required).map(([id, r]) => ({
        id,
        required: r,
      }))),
    restartAfterNextCommit: () => void (crash = true),
  };
}
