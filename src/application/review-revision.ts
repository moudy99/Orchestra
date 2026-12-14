import {
  checkRound,
  type Accepted,
  type CheckedRound,
  type ReviewRound,
  type RoundProblem,
} from "../domain/review-round.ts";
import type { Intent } from "./ports/journal.ts";

export type RecordedRound = Readonly<{ round: ReviewRound; checked: CheckedRound }>;
export type ScoredFinding = Readonly<{ id: string; required: boolean }>;
export type ReviewTransaction = {
  baseline(projectId: string, runId: string): string | undefined;
  head(projectId: string, runId: string): string | undefined;
  rounds(projectId: string, runId: string): readonly RecordedRound[];
  scores(
    projectId: string,
    runId: string,
    artifactId: string,
  ): readonly ScoredFinding[] | undefined;
  save(projectId: string, runId: string, recorded: RecordedRound): void;
  started(projectId: string, runId: string, head: string): boolean;
  enqueue(projectId: string, intent: Intent): void;
};
export type ReviewDeps = Readonly<{
  transact: <T>(work: (tx: ReviewTransaction) => Promise<T>) => Promise<T>;
}>;
type Held = Readonly<{
  kind: "held";
  reason: "unscored" | "stale-head" | "unreviewed" | "missing-recheck" | "open-issues";
  ids: readonly string[];
}>;
export type RoundRecorded =
  | Readonly<{ kind: "recorded" | "replay"; recorded: RecordedRound }>
  | Readonly<{ kind: "refused"; reason: RoundProblem["reason"]; ids: readonly string[] }>
  | Held
  | Readonly<{ kind: "not-found" | "conflict" }>;
export type Admission =
  Readonly<{ kind: "admitted" | "replay"; head: string }> | Held | Readonly<{ kind: "not-found" }>;
type Ledger = Readonly<{ open: readonly Accepted[]; known: readonly Accepted[] }>;

function ledger(
  tx: ReviewTransaction,
  projectId: string,
  runId: string,
  rounds: readonly RecordedRound[],
): Ledger | Held {
  const open = new Map<string, string>();
  const known = new Map<string, string>();
  for (const { round, checked } of rounds) {
    for (const id of checked.fixed) open.delete(id);
    const scores = tx.scores(projectId, runId, round.scoreArtifactId);
    if (!scores) return { kind: "held", reason: "unscored", ids: [round.roundId] };
    const required = new Set(scores.filter((s) => s.required).map((s) => s.id));
    for (const finding of checked.findings) {
      if (!required.has(finding.id)) continue;
      open.set(finding.canonicalId, finding.reproduction);
      known.set(finding.canonicalId, finding.reproduction);
    }
  }
  const list = (entries: Map<string, string>) =>
    [...entries].map(([id, reproduction]) => ({ id, reproduction }));
  return { open: list(open), known: list(known) };
}

export function recordRound(
  deps: ReviewDeps,
  projectId: string,
  runId: string,
  round: ReviewRound,
): Promise<RoundRecorded> {
  return deps.transact(async (tx): Promise<RoundRecorded> => {
    const baseline = tx.baseline(projectId, runId);
    const head = tx.head(projectId, runId);
    if (!baseline || !head) return { kind: "not-found" };
    const rounds = tx.rounds(projectId, runId);
    const prior = rounds.find((r) => r.round.roundId === round.roundId);
    if (prior)
      return JSON.stringify(prior.round) === JSON.stringify(round)
        ? { kind: "replay", recorded: prior }
        : { kind: "conflict" };
    const state = ledger(tx, projectId, runId, rounds);
    if ("kind" in state) return state;
    const checked = checkRound(round, { baseline, head, ...state });
    if (!checked.ok) return { kind: "refused", reason: checked.reason, ids: checked.ids ?? [] };
    const recorded = { round, checked };
    tx.save(projectId, runId, recorded);
    tx.enqueue(projectId, { id: "score:" + round.roundId, kind: "score" });
    return { kind: "recorded", recorded };
  });
}

export function requestTesting(
  deps: ReviewDeps,
  projectId: string,
  runId: string,
  head: string,
): Promise<Admission> {
  return deps.transact(async (tx): Promise<Admission> => {
    const current = tx.head(projectId, runId);
    if (!current) return { kind: "not-found" };
    if (head !== current) return { kind: "held", reason: "stale-head", ids: [] };
    if (tx.started(projectId, runId, head)) return { kind: "replay", head };
    const rounds = tx.rounds(projectId, runId);
    const state = ledger(tx, projectId, runId, rounds);
    if ("kind" in state) return state;
    const ids = state.open.map((o) => o.id);
    if (rounds.at(-1)?.round.head !== head)
      return { kind: "held", reason: ids.length ? "missing-recheck" : "unreviewed", ids };
    if (ids.length) return { kind: "held", reason: "open-issues", ids };
    tx.enqueue(projectId, { id: "test:" + head, kind: "test" });
    return { kind: "admitted", head };
  });
}
