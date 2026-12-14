import { coverage } from "./decisions.ts";
import type { Index, Issue } from "./issues.ts";

export type Disposition = Readonly<{
  canonicalId: string;
  decision: "valid" | "invalid";
  rationale: string;
  evidence: string;
}>;
export type Defect = Readonly<{
  canonicalId: string;
  sourceAliases: readonly string[];
  criterionId: string;
  head: string;
  reproduction: string;
  decision: "valid" | "invalid";
  rationale: string;
  evidence: string;
}>;
export type Unresolved = Readonly<{
  ids: readonly string[];
  reason:
    | "conflicting"
    | "incompatible"
    | "unknown"
    | "no-decision"
    | "duplicate"
    | "unexpected"
    | "no-rationale";
}>;
export type Adjudication =
  | Readonly<{ kind: "blocked"; unresolved: readonly Unresolved[] }>
  | Readonly<{ kind: "routed"; defects: readonly Defect[]; required: readonly Defect[] }>;

export function adjudicate(
  index: Index,
  dispositions: readonly Disposition[],
  head: string,
): Adjudication {
  const unresolved: Unresolved[] = index.open.map((m) => ({ ids: m.refs, reason: m.reason }));
  const gaps = coverage(
    index.issues.map((i) => i.canonicalId),
    dispositions.map((d) => d.canonicalId),
  );
  if (gaps.missing.length) unresolved.push({ ids: gaps.missing, reason: "no-decision" });
  if (gaps.duplicate.length) unresolved.push({ ids: gaps.duplicate, reason: "duplicate" });
  if (gaps.unexpected.length) unresolved.push({ ids: gaps.unexpected, reason: "unexpected" });
  const thin = dispositions.filter((d) => !d.rationale.trim() || !d.evidence.trim());
  if (thin.length) unresolved.push({ ids: thin.map((d) => d.canonicalId), reason: "no-rationale" });
  if (unresolved.length) return { kind: "blocked", unresolved };
  const byId = new Map(dispositions.map((d) => [d.canonicalId, d]));
  const defects = index.issues.map((issue) => {
    const disposition = byId.get(issue.canonicalId);
    if (!disposition) throw Error("Coverage passed without a disposition for " + issue.canonicalId);
    return defect(issue, disposition, head);
  });
  return { kind: "routed", defects, required: defects.filter((d) => d.decision === "valid") };
}

function defect(issue: Issue, disposition: Disposition, head: string): Defect {
  return {
    canonicalId: issue.canonicalId,
    sourceAliases: issue.sourceAliases,
    criterionId: issue.criterionId,
    head,
    reproduction: issue.reproduction,
    decision: disposition.decision,
    rationale: disposition.rationale,
    evidence: disposition.evidence,
  };
}
