import type {
  CorrectionDeps,
  CorrectionTransaction,
  Pause,
} from "../../src/application/request-correction.ts";
import type { Intent } from "../../src/application/ports/journal.ts";
import type { Limits, Round } from "../../src/domain/progress.ts";

type Rows = { rounds: Round[]; intents: Intent[]; pauses: Pause[] };

export function correctionHistory(
  limits: Limits,
  seed: Round[] = [],
  aliases: Record<string, string> = {},
) {
  let rows: Rows = { rounds: [...seed], intents: [], pauses: [] };
  let lock: Promise<unknown> = Promise.resolve();
  let crash = false;
  const unverified = new Set<string>();
  const deps: CorrectionDeps = {
    limits,
    transact: (work) => {
      const run = lock.then(async () => {
        const draft: Rows = {
          rounds: [...rows.rounds],
          intents: [...rows.intents],
          pauses: [...rows.pauses],
        };
        const tx: CorrectionTransaction = {
          history: (p, r) => (p === "P1" && r === "run" ? draft.rounds : undefined),
          canonical: (p, r, id) =>
            p === "P1" && r === "run"
              ? Object.hasOwn(aliases, id)
                ? aliases[id]
                : undefined
              : undefined,
          verified: (p, r, gate, head) =>
            p === "P1" && r === "run" && !unverified.has(gate + ":" + head),
          record: (_p, _r, round) => void draft.rounds.push(round),
          enqueue: (_p, intent) => void draft.intents.push(intent),
          pause: (_p, _r, pause) => void draft.pauses.push(pause),
          paused: (p, r, roundId) =>
            p === "P1" && r === "run" ? draft.pauses.find((x) => x.roundId === roundId) : undefined,
        };
        await Promise.resolve();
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
    restartAfterNextCommit: () => void (crash = true),
    unverify: (gate: string, head: string) => void unverified.add(gate + ":" + head),
  };
}
