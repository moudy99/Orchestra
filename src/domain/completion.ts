import type { Report } from "./evidence.ts";

export type Proof = Readonly<{ id: string; digest: string }>;
export type Claim = Extract<Report, { kind: "final" }>["payload"];
type Outcome = Claim["coverage"][number]["outcome"];
export type Switch = Readonly<{ assignmentId: string; from: string; to: string; reason: string }>;
export type Usage = Readonly<{ inputTokens: number; outputTokens: number }> | null;

export type CompletionFacts = Readonly<{
  runId: string;
  scopeDigest: string;
  head: string;
  commits: readonly string[];
  criteria: readonly string[];
  coverage: Readonly<Record<string, Outcome>>;
  members: readonly string[];
  reports: Readonly<Record<string, Proof>>;
  accepted: readonly Readonly<{ id: string; recheck: Proof | null }>[];
  rejected: readonly Readonly<{ id: string; rationale: string }>[];
  advisories: readonly string[];
  switches: readonly Switch[];
  unsettled: readonly string[];
  usage: Usage;
}>;

export type FinalIndex = Readonly<{
  schemaVersion: 1;
  runId: string;
  scopeDigest: string;
  head: string;
  commits: readonly string[];
  criterionOutcomes: readonly Readonly<{ id: string; outcome: Outcome }>[];
  artifacts: readonly Proof[];
  issues: Readonly<{
    fixed: readonly Readonly<{ id: string; recheckId: string }>[];
    rejected: CompletionFacts["rejected"];
  }>;
  advisories: readonly string[];
  switches: readonly Switch[];
  usage: Usage;
  limitations: readonly string[];
}>;

export type Completion =
  Readonly<{ ok: true; index: FinalIndex }> | Readonly<{ ok: false; missing: readonly string[] }>;

const done = (outcome: Outcome | undefined) => outcome === "passed" || outcome === "not-applicable";
const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

export function requiredProofs(facts: CompletionFacts): Proof[] {
  const reports = facts.members.flatMap((m) => facts.reports[m] ?? []);
  return [...reports, ...facts.accepted.flatMap((issue) => issue.recheck ?? [])];
}

function missingProofs(
  facts: CompletionFacts,
  claim: Claim,
  unavailable: ReadonlySet<string>,
): string[] {
  const gone = (proof: Proof | null | undefined) => !proof || unavailable.has(proof.id);
  return [
    ...(claim.scopeDigest === facts.scopeDigest ? [] : ["claim:scope"]),
    ...(same(claim.commits, facts.commits) ? [] : ["claim:commits"]),
    ...(facts.commits.at(-1) === facts.head ? [] : ["head:" + facts.head]),
    ...facts.criteria.filter((id) => !done(facts.coverage[id])).map((id) => "criterion:" + id),
    ...facts.members.filter((m) => gone(facts.reports[m])).map((m) => "report:" + m),
    ...facts.accepted.filter((i) => gone(i.recheck)).map((i) => "recheck:" + i.id),
    ...facts.unsettled.map((key) => "operation:" + key),
  ];
}

export function checkCompletion(
  facts: CompletionFacts,
  claim: Claim,
  unavailable: ReadonlySet<string>,
): Completion {
  const missing = missingProofs(facts, claim, unavailable);
  if (missing.length || !facts.criteria.length || !facts.members.length)
    return { ok: false, missing: missing.length ? missing : ["criteria-or-members"] };
  return {
    ok: true,
    index: {
      schemaVersion: 1,
      runId: facts.runId,
      scopeDigest: facts.scopeDigest,
      head: facts.head,
      commits: facts.commits,
      criterionOutcomes: facts.criteria.flatMap((id) => {
        const outcome = facts.coverage[id];
        return outcome ? [{ id, outcome }] : [];
      }),
      artifacts: requiredProofs(facts),
      issues: {
        fixed: facts.accepted.flatMap((i) =>
          i.recheck ? [{ id: i.id, recheckId: i.recheck.id }] : [],
        ),
        rejected: facts.rejected,
      },
      advisories: facts.advisories,
      switches: facts.switches,
      usage: facts.usage,
      limitations: claim.limitations,
    },
  };
}
