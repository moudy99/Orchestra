import {
  chargeRound,
  correction,
  sameRound,
  type Correction,
  type Exhausted,
  type Gate,
  type Limits,
  type Round,
} from "../domain/progress.ts";
import type { Intent } from "./ports/journal.ts";

export type Pause = Readonly<{
  roundId: string;
  round: Round;
  exhausted: Exhausted;
  history: readonly Round[];
}>;
export type CorrectionTransaction = {
  history(projectId: string, runId: string): readonly Round[] | undefined;
  canonical(projectId: string, runId: string, id: string): string | undefined;
  verified(projectId: string, runId: string, sourceGate: Gate, head: string): boolean;
  record(projectId: string, runId: string, round: Round): void;
  enqueue(projectId: string, intent: Intent): void;
  pause(projectId: string, runId: string, pause: Pause): void;
  paused(projectId: string, runId: string, roundId: string): Pause | undefined;
};
export type CorrectionDeps = Readonly<{
  limits: Limits;
  transact: <T>(work: (tx: CorrectionTransaction) => Promise<T>) => Promise<T>;
}>;
export type CorrectionRequest = Readonly<{
  runId: string;
  roundId: string;
  sourceGate: Gate;
  head: string;
  ids: readonly string[];
}>;
export type Requested =
  | Readonly<{ kind: "charged" | "replay"; correction: Correction }>
  | Readonly<{ kind: "paused"; pause: Pause }>
  | Readonly<{ kind: "held"; unresolved: readonly string[] }>
  | Readonly<{ kind: "not-found" | "invalid" | "conflict" }>;

export function requestCorrection(
  deps: CorrectionDeps,
  projectId: string,
  request: CorrectionRequest,
): Promise<Requested> {
  return deps.transact(async (tx): Promise<Requested> => {
    const history = tx.history(projectId, request.runId);
    if (!history) return { kind: "not-found" };
    const resolved = request.ids.map((id) => tx.canonical(projectId, request.runId, id));
    const known = resolved.filter((id): id is string => id !== undefined);
    const unresolved = request.ids.filter((_, i) => resolved[i] === undefined);
    const verified = tx.verified(projectId, request.runId, request.sourceGate, request.head);
    if (!verified || unresolved.length > 0) {
      const prior = history.find((r) => r.roundId === request.roundId);
      if (!prior) return { kind: "held", unresolved };
      const asked = { ...request, canonicalIds: known };
      return sameRound(prior, asked, unresolved.length === 0)
        ? { kind: "replay", correction: correction(history, prior) }
        : { kind: "conflict" };
    }
    const { runId, ids, ...rest } = request;
    const round: Round = { ...rest, canonicalIds: [...new Set(known)] };
    const charge = chargeRound(history, round, deps.limits);
    if (charge.kind === "exhausted") {
      const recorded = tx.paused(projectId, runId, request.roundId);
      if (recorded)
        return sameRound(recorded.round, round)
          ? { kind: "paused", pause: recorded }
          : { kind: "conflict" };
      const pause = { roundId: request.roundId, round, exhausted: charge.exhausted, history };
      tx.pause(projectId, runId, pause);
      return { kind: "paused", pause };
    }
    if (charge.kind !== "charged") return charge;
    const { roundId, sourceGate, head, canonicalIds } = charge.correction;
    tx.record(projectId, runId, { roundId, sourceGate, head, canonicalIds });
    tx.enqueue(projectId, { id: "correct:" + roundId, kind: "plan" });
    return charge;
  });
}
