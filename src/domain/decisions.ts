import type { TeamPolicy } from "./team.ts";

export type TestReport = { agent: string; head: string; passedCoverage: true; bugs: string[] };
export type Event = { minutes: number } & (
  | { step: "interview"; draft: string }
  | { step: "confirm"; draft: string; decision: "approve" | "revise" }
  | { step: "plan"; ready: true }
  | { step: "implement"; head: string }
  | { step: "review"; head: string; findings: string[] }
  | { step: "score"; head: string; decisions: { id: string; score: number }[] }
  | { step: "test"; reports: TestReport[] }
  | { step: "validate"; head: string; decisions: { id: string; valid: boolean }[] }
  | { step: "report"; head: string; published: true }
);

export function newRun(entry: string) {
  return {
    current: entry,
    trace: [] as string[],
    draft: "",
    head: "",
    elapsed: 0,
    reviews: 0,
    bugs: 0,
    pending: [] as string[],
    fixes: [] as string[],
    commits: new Set<string>(),
    attempts: new Map<string, number>(),
  };
}

export type Run = ReturnType<typeof newRun>;
type Decision = { outcome: string } | { pause: string };
type Evaluation = Extract<Event, { step: "score" | "validate" }>;

function covers(expected: string[], actual: string[]) {
  const set = new Set(actual);
  return (
    expected.length === actual.length &&
    set.size === actual.length &&
    expected.every((x) => set.has(x))
  );
}

function evaluate(run: Run, event: Evaluation, team: TeamPolicy): Decision {
  if (
    event.head !== run.head ||
    !covers(
      run.pending,
      event.decisions.map((d) => d.id),
    )
  )
    return { pause: "stale or incomplete decisions" };
  const accepted =
    event.step === "score"
      ? event.decisions.filter((d) => d.score > team.reviewFixAbove)
      : event.decisions.filter((d) => d.valid);
  run.fixes = accepted.map((d) => d.id);
  if (!run.fixes.length) return { outcome: "pass" };

  const { limits } = team;
  if (run.reviews + run.bugs >= limits.totalFixes) return { pause: "correction limit" };
  if (event.step === "score" && run.reviews >= limits.reviewFixes)
    return { pause: "correction limit" };
  if (event.step === "validate" && run.bugs >= limits.bugFixes)
    return { pause: "correction limit" };
  const count = (id: string) => run.attempts.get(id) ?? 0;
  if (run.fixes.some((id) => count(id) >= limits.fixesPerIssue)) return { pause: "issue limit" };

  for (const id of run.fixes) run.attempts.set(id, count(id) + 1);
  if (event.step === "score") run.reviews++;
  else run.bugs++;
  return { outcome: "fix" };
}

// Mutate only a replay's own state. No global state, clock or provider access.
export function decide(run: Run, event: Event, team: TeamPolicy, testers: string[]): Decision {
  switch (event.step) {
    case "interview":
      run.draft = event.draft;
      return { outcome: "draft" };
    case "confirm":
      if (event.draft !== run.draft) return { pause: "stale confirmation" };
      return { outcome: event.decision };
    case "plan":
      return { outcome: "ready" };
    case "implement":
      if (run.commits.has(event.head)) return { pause: "no new commit" };
      run.commits.add(event.head);
      run.head = event.head;
      return { outcome: "committed" };
    case "review":
      if (event.head !== run.head) return { pause: "stale review" };
      run.pending = event.findings;
      return { outcome: "reviewed" };
    case "score":
    case "validate":
      return evaluate(run, event, team);
    case "test":
      if (
        !covers(
          testers,
          event.reports.map((r) => r.agent),
        ) ||
        event.reports.some((r) => r.head !== run.head)
      )
        return { pause: "missing, duplicate or stale tests" };
      run.pending = [...new Set(event.reports.flatMap((r) => r.bugs))];
      return { outcome: "collected" };
    case "report":
      if (event.head !== run.head) return { pause: "stale report" };
      return { outcome: "published" };
  }
}
