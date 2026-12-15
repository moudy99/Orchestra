type Artifact = { id: string; digest: string };
type Model = { instanceId: string; model: string };
type Coverage = {
  id: string;
  outcome: "passed" | "failed" | "blocked" | "not-applicable";
  evidence: string;
};
type Task = {
  id: string;
  paths: string[];
  predecessors: string[];
  criterionIds: string[];
  issueIds: string[];
  verification: string;
  rollback: string;
};
type Finding = {
  id: string;
  trigger: string;
  impact: string;
  location: string;
  evidence: string;
  correction: string;
};
type Decision = {
  id: string;
  aliases: string[];
  reproduction: string;
  decision: "valid" | "invalid" | "unresolved";
  rationale: string;
  evidence: string;
};

type Payloads = {
  requirements: {
    revision: number;
    goal: string;
    criteria: { id: string; expected: string }[];
    assumptions: string[];
    exclusions: string[];
    unresolved: string[];
  };
  plan: { scopeDigest: string; expectedParent: string; tasks: Task[] };
  implementation: {
    parent: string;
    paths: string[];
    attemptedIds: string[];
    checks: string[];
    risks: string[];
  };
  review: { baseline: string; findings: Finding[]; rechecks: Coverage[] };
  scores: { scores: { id: string; value: number; reason: string; evidence: string }[] };
  test: {
    environment: string;
    checks: string[];
    coverage: Coverage[];
    defects: { id: string; reproduction: string; evidence: string }[];
  };
  bugs: { decisions: Decision[] };
  task: { outcome: "done" | "fix"; summary: string; findings: string[] };
  final: {
    scopeDigest: string;
    commits: string[];
    coverage: Coverage[];
    artifacts: Artifact[];
    advisories: string[];
    rejectedBugs: string[];
    limitations: string[];
    usage: { inputTokens: number; outputTokens: number } | null;
  };
};

// These are claims. A later use case must compare them with the trusted dispatch record.
type Envelope = {
  schemaVersion: 1;
  runId: string;
  visitId: string;
  assignmentId: string;
  attemptId: string;
  eventId: string;
  snapshotDigest: string;
  head: string;
  parentDigests: Artifact[];
  requestedModel: Model;
  actualModel: Model;
  startedAt: string;
  finishedAt: string;
  status: "completed";
};
export type Report = {
  [K in keyof Payloads]: Envelope & { kind: K; payload: Payloads[K] };
}[keyof Payloads];

export function firstDuplicate(ids: readonly string[]): number {
  const seen = new Set<string>();
  for (const [index, id] of ids.entries()) {
    if (seen.has(id)) return index;
    seen.add(id);
  }
  return -1;
}
