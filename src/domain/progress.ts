import type { TeamPolicy } from "./team.ts";

export type Limits = Pick<
  TeamPolicy["limits"],
  "reviewFixes" | "bugFixes" | "totalFixes" | "fixesPerIssue"
>;
export type Gate = "review" | "qa";
export type Round = Readonly<{
  roundId: string;
  sourceGate: Gate;
  head: string;
  canonicalIds: readonly string[];
}>;
export type Correction = Round &
  Readonly<{
    reviewRounds: number;
    qaRounds: number;
    totalRounds: number;
    attempts: Readonly<Record<string, number>>;
  }>;
export type Exhausted = Readonly<{
  limit: "review" | "qa" | "total" | "issue";
  used: number;
  allowed: number;
  issueId?: string;
}>;
export type Charge =
  | Readonly<{ kind: "charged" | "replay"; correction: Correction }>
  | Readonly<{ kind: "exhausted"; exhausted: Exhausted }>
  | Readonly<{ kind: "invalid" | "conflict" }>;

export function correction(history: readonly Round[], round: Round): Correction {
  const index = history.findIndex((r) => r.roundId === round.roundId);
  if (index < 0) throw Error("Round " + round.roundId + " is not in the history.");
  const upTo = history.slice(0, index + 1);
  const attempts = Object.fromEntries(
    round.canonicalIds.map((id) => [id, upTo.filter((r) => r.canonicalIds.includes(id)).length]),
  );
  return {
    ...round,
    reviewRounds: upTo.filter((r) => r.sourceGate === "review").length,
    qaRounds: upTo.filter((r) => r.sourceGate === "qa").length,
    totalRounds: upTo.length,
    attempts,
  };
}

export function chargeRound(history: readonly Round[], request: Round, limits: Limits): Charge {
  const ids = [...new Set(request.canonicalIds)];
  if (!request.roundId || !request.head || ids.length === 0) return { kind: "invalid" };
  const round: Round = { ...request, canonicalIds: ids };
  const prior = history.find((r) => r.roundId === round.roundId);
  if (prior)
    return sameRound(prior, round)
      ? { kind: "replay", correction: correction(history, prior) }
      : { kind: "conflict" };
  const exhausted = firstExhausted(history, round, limits);
  if (exhausted) return { kind: "exhausted", exhausted };
  const next = [...history, round];
  return { kind: "charged", correction: correction(next, round) };
}

function firstExhausted(
  history: readonly Round[],
  round: Round,
  limits: Limits,
): Exhausted | undefined {
  const gate = round.sourceGate;
  const used = history.filter((r) => r.sourceGate === gate).length;
  const allowed = gate === "review" ? limits.reviewFixes : limits.bugFixes;
  if (used >= allowed) return { limit: gate, used, allowed };
  if (history.length >= limits.totalFixes)
    return { limit: "total", used: history.length, allowed: limits.totalFixes };
  for (const issueId of round.canonicalIds) {
    const attempts = history.filter((r) => r.canonicalIds.includes(issueId)).length;
    if (attempts >= limits.fixesPerIssue)
      return { limit: "issue", used: attempts, allowed: limits.fixesPerIssue, issueId };
  }
  return undefined;
}

export function sameRound(prior: Round, request: Round, complete = true): boolean {
  const recorded = new Set(prior.canonicalIds);
  const requested = new Set(request.canonicalIds);
  const covered = [...requested].every((id) => recorded.has(id));
  return (
    prior.sourceGate === request.sourceGate &&
    prior.head === request.head &&
    covered &&
    (!complete || recorded.size === requested.size)
  );
}
