import { checkRepeats, corrections, type Repeat } from "./graph-safety.ts";
import { completed, policyOf, type Graph } from "./graph.ts";
import type { Diagnostic } from "./revision.ts";

export type GraphRun = Readonly<{
  node: string;
  visits: number;
  nodeVisits: Readonly<Record<string, number>>;
  elapsed: number;
  counters: Readonly<Record<string, number>>;
  fixes: number;
  perIssue: Readonly<Record<string, number>>;
  base: string;
  head: string;
  commits: readonly string[];
  draft: string | null;
  pending: readonly string[];
}>;

export type Outcome = Readonly<{
  node: string;
  outcome: string;
  head?: string;
  draft?: string;
  issues?: readonly string[];
  elapsed?: number;
}>;

export type Advance =
  | Readonly<{ kind: "next"; run: GraphRun; node: string }>
  | Readonly<{ kind: "final"; run: GraphRun; status: "completed" | "stopped"; reason: string }>
  | Readonly<{ kind: "hold"; reason: string }>;

export function startRun(entry: string, base: string): GraphRun {
  return {
    node: entry,
    visits: 0,
    nodeVisits: {},
    elapsed: 0,
    counters: {},
    fixes: 0,
    perIssue: {},
    base,
    head: base,
    commits: [],
    draft: null,
    pending: [],
  };
}

function held(reason: string): Advance {
  return { kind: "hold", reason };
}

function stopped(run: GraphRun, reason: string): Advance {
  return { kind: "final", run, status: "stopped", reason };
}

function allowed(graph: Graph, node: string, outcome: string) {
  const kind = graph.revision.nodes[node].kind;
  const policy = policyOf(kind);
  return (
    Boolean(policy?.outcomes.includes(outcome)) &&
    Object.hasOwn(graph.revision.nodes[node].edges, outcome)
  );
}

function repeatOf(repeats: readonly Repeat[], node: string, outcome: string) {
  return repeats.find((repeat) => repeat.from === node && repeat.outcome === outcome);
}

function reportsHead(graph: Graph, node: string) {
  const report = policyOf(graph.revision.nodes[node].kind)?.report;
  return (
    report === "review" ||
    report === "scores" ||
    report === "test" ||
    report === "bugs" ||
    report === "final"
  );
}

function advanceHead(graph: Graph, run: GraphRun, outcome: Outcome): GraphRun | Advance {
  const kind = graph.revision.nodes[run.node].kind;
  if (kind === "change") {
    const head = run.base ? outcome.head : "change-" + (run.commits.length + 1);
    if (!head) return held("the writer reported no commit");
    if (run.commits.includes(head)) return held("no new commit");
    return { ...run, head, commits: [...run.commits, head] };
  }
  if (run.base && reportsHead(graph, run.node) && outcome.head !== run.head)
    return held("stale head");
  return run;
}

function countFix(run: GraphRun, issues: readonly string[], limit: number, perIssue: number) {
  const fixes = run.fixes + 1;
  if (fixes > limit) return stopped(run, "correction limit");
  const used = { ...run.perIssue };
  for (const id of issues) {
    const next = (used[id] ?? 0) + 1;
    if (next > perIssue) return stopped(run, "issue limit");
    used[id] = next;
  }
  return { ...run, fixes, perIssue: used };
}

function countRepeat(
  run: GraphRun,
  repeat: Repeat,
  issues: readonly string[],
  limits: Readonly<Record<string, number>>,
): GraphRun | Advance {
  const used = (run.counters[repeat.counter] ?? 0) + 1;
  if (used > repeat.limit) return stopped(run, repeat.counter + " limit reached");
  const counted = { ...run, counters: { ...run.counters, [repeat.counter]: used } };
  if (!corrections.includes(repeat.counter)) return counted;
  return countFix(counted, issues, limits.totalFixes ?? 0, limits.fixesPerIssue ?? 0);
}

export function advance(graph: Graph, run: GraphRun, outcome: Outcome): Advance {
  if (outcome.node !== run.node) return held("outcome from another step");
  const { limits } = graph.revision;
  if (!allowed(graph, run.node, outcome.outcome)) return held("unknown outcome");
  const kind = graph.revision.nodes[run.node].kind;
  if (kind === "human" && outcome.draft !== run.draft) return held("stale confirmation");
  const visits = run.visits + 1;
  if (visits > limits.maxSteps) return stopped(run, "step limit");
  const elapsed = run.elapsed + (outcome.elapsed ?? 0);
  if (elapsed >= limits.runMinutes) return stopped(run, "run time limit");
  const draft = kind === "requirements" && outcome.draft !== undefined ? outcome.draft : run.draft;
  const headed = advanceHead(graph, { ...run, visits, elapsed, draft }, outcome);
  if ("kind" in headed) return headed;
  const issues = outcome.issues ?? [];
  const pending = outcome.issues ? { ...headed, pending: issues } : headed;
  const repeat = repeatOf(checkRepeats(graph).repeats, run.node, outcome.outcome);
  const counted = repeat ? countRepeat(pending, repeat, issues, limits) : pending;
  if ("kind" in counted) return counted;
  const nodeVisits = {
    ...counted.nodeVisits,
    [run.node]: (counted.nodeVisits[run.node] ?? 0) + 1,
  };
  const target = graph.revision.nodes[run.node].edges[outcome.outcome].to;
  if (target === completed)
    return {
      kind: "final",
      run: { ...counted, nodeVisits },
      status: "completed",
      reason: "completed",
    };
  return { kind: "next", run: { ...counted, nodeVisits, node: target }, node: target };
}

export function holdDiagnostic(result: Advance): Diagnostic | undefined {
  return result.kind === "hold"
    ? { code: "held", path: "/nodes", message: result.reason }
    : undefined;
}
