import { coverage } from "./decisions.ts";

export type Finding = Readonly<{ id: string; title: string; reproduction: string }>;
export type Recheck = Readonly<{
  id: string;
  head: string;
  outcome: "fixed" | "present";
  evidence: string;
}>;
export type ReviewRound = Readonly<{
  roundId: string;
  baseline: string;
  head: string;
  priorAcceptedIds: readonly string[];
  findings: readonly Finding[];
  rechecks: readonly Recheck[];
  scoreArtifactId: string;
}>;
export type Accepted = Readonly<{ id: string; reproduction: string }>;
export type RoundContext = Readonly<{
  baseline: string;
  head: string;
  open: readonly Accepted[];
  known: readonly Accepted[];
}>;
export type RoundProblem = Readonly<{
  ok: false;
  reason:
    | "wrong-baseline"
    | "stale-head"
    | "prior-mismatch"
    | "missing-recheck"
    | "foreign-recheck"
    | "unexpected-recheck";
  ids?: readonly string[];
}>;
export type CanonicalFinding = Finding & Readonly<{ canonicalId: string; reopened: boolean }>;
export type CheckedRound = Readonly<{
  ok: true;
  fixed: readonly string[];
  present: readonly string[];
  findings: readonly CanonicalFinding[];
}>;

function recheckProblem(round: ReviewRound, open: readonly string[]): RoundProblem | undefined {
  const foreign = round.rechecks.filter((r) => r.head !== round.head).map((r) => r.id);
  if (foreign.length) return { ok: false, reason: "foreign-recheck", ids: foreign };
  const blank = round.rechecks.filter((r) => !r.evidence.trim()).map((r) => r.id);
  const gaps = coverage(
    open,
    round.rechecks.map((r) => r.id),
  );
  const missing = [...gaps.missing, ...blank];
  if (missing.length) return { ok: false, reason: "missing-recheck", ids: missing };
  const extra = [...gaps.duplicate, ...gaps.unexpected];
  if (extra.length) return { ok: false, reason: "unexpected-recheck", ids: extra };
  return undefined;
}

function canonical(finding: Finding, context: RoundContext): CanonicalFinding {
  const match = context.known.find((k) => k.reproduction === finding.reproduction);
  const canonicalId = match?.id ?? finding.id;
  const reopened = !!match && !context.open.some((o) => o.id === canonicalId);
  return { ...finding, canonicalId, reopened };
}

export function checkRound(round: ReviewRound, context: RoundContext): CheckedRound | RoundProblem {
  if (round.baseline !== context.baseline) return { ok: false, reason: "wrong-baseline" };
  if (round.head !== context.head) return { ok: false, reason: "stale-head" };
  const open = context.open.map((o) => o.id);
  const declared = coverage(open, round.priorAcceptedIds);
  const undeclared = [...declared.missing, ...declared.duplicate, ...declared.unexpected];
  if (undeclared.length) return { ok: false, reason: "prior-mismatch", ids: undeclared };
  const problem = recheckProblem(round, open);
  if (problem) return problem;
  const by = (outcome: Recheck["outcome"]) =>
    round.rechecks.filter((r) => r.outcome === outcome).map((r) => r.id);
  return {
    ok: true,
    fixed: by("fixed"),
    present: by("present"),
    findings: round.findings.map((finding) => canonical(finding, context)),
  };
}
