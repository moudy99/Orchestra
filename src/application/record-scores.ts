import { routeScores, type Coverage, type Score } from "../domain/decisions.ts";

export type Review = Readonly<{
  reviewId: string;
  head: string;
  findingIds: readonly string[];
  reportDigest: string;
}>;
export type Disposition = Readonly<{
  id: string;
  score: number;
  reason: string;
  evidence: string;
  required: boolean;
}>;
export type EvaluationRecord = Readonly<{
  projectId: string;
  runId: string;
  reviewId: string;
  head: string;
  reportDigest: string;
  dispositions: readonly Disposition[];
}>;
export type Proposal =
  | Readonly<{ kind: "correction"; issueIds: readonly string[]; advisoryIds: readonly string[] }>
  | Readonly<{ kind: "clear"; advisoryIds: readonly string[] }>
  | (Readonly<{
      kind: "pause";
      reason: "absent-review" | "stale" | "incomplete" | "out-of-range" | "already-scored";
    }> &
      Partial<Coverage>);
export type ScoreDeps = Readonly<{
  review: (projectId: string, runId: string, reviewId: string) => Review | undefined;
  recorded: (projectId: string, runId: string, reviewId: string) => EvaluationRecord | undefined;
  record: (record: EvaluationRecord) => void;
  fixAbove: number;
}>;

export function recordScores(
  deps: ScoreDeps,
  projectId: string,
  runId: string,
  evaluation: Readonly<{ reviewId: string; head: string; scores: readonly Score[] }>,
): Proposal {
  if (deps.recorded(projectId, runId, evaluation.reviewId))
    return { kind: "pause", reason: "already-scored" };
  const review = deps.review(projectId, runId, evaluation.reviewId);
  if (!review) return { kind: "pause", reason: "absent-review" };
  const routed = routeScores(review, evaluation, deps.fixAbove);
  if (!routed.ok) {
    const { ok, ...pause } = routed;
    return { kind: "pause", ...pause };
  }
  const byId = new Map(evaluation.scores.map((s) => [s.id, s]));
  const dispositions = review.findingIds.map((id) => {
    const score = byId.get(id) as Score;
    return { ...score, required: routed.requiredIds.includes(id) };
  });
  const { reviewId, head, reportDigest } = review;
  deps.record({ projectId, runId, reviewId, head, reportDigest, dispositions });
  if (routed.requiredIds.length === 0) return { kind: "clear", advisoryIds: routed.advisoryIds };
  return { kind: "correction", issueIds: routed.requiredIds, advisoryIds: routed.advisoryIds };
}
