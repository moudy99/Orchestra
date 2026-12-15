import { completed, reach, type Dominance, type Graph } from "./graph.ts";
import { issue, type Diagnostic } from "./revision.ts";

export const approval = "approval";
export const corrections: readonly string[] = ["reviewFixes", "bugFixes"];

export type Repeat = Readonly<{
  from: string;
  outcome: string;
  to: string;
  counter: string;
  limit: number;
  exits: readonly string[];
}>;

function edges(graph: Graph) {
  return Object.entries(graph.revision.nodes).flatMap(([from, node]) =>
    Object.entries(node.edges).map(([outcome, edge]) => ({ from, outcome, ...edge })),
  );
}

function counterLimit(graph: Graph, from: string, counter: string) {
  const { budgets, limits, nodes } = graph.revision;
  if (counter === approval) return nodes[from].kind === "human" ? limits.maxSteps : undefined;
  if (corrections.includes(counter)) return limits[counter];
  return Object.hasOwn(budgets, counter) ? budgets[counter] : undefined;
}

export function checkRepeats(graph: Graph): { repeats: Repeat[]; diagnostics: Diagnostic[] } {
  const repeats: Repeat[] = [];
  const diagnostics: Diagnostic[] = [];
  for (const { from, outcome, to, repeat } of edges(graph)) {
    if (repeat === undefined) continue;
    const at = graph.pointer("edge:" + from + ":" + outcome) + "/repeat";
    const limit = counterLimit(graph, from, repeat);
    const exits = Object.entries(graph.revision.nodes[from].edges)
      .filter(([, edge]) => edge.repeat === undefined)
      .map(([name]) => name);
    if (limit === undefined || !Number.isSafeInteger(limit) || limit < 1)
      diagnostics.push(issue("invalid-repeat", at));
    else if (!exits.length) diagnostics.push(issue("repeat-without-exit", at));
    else repeats.push({ from, outcome, to, counter: repeat, limit, exits });
  }
  return { repeats, diagnostics };
}

type Route = ReturnType<typeof edges>[number];

function closingEdges(routes: readonly Route[]) {
  const next = (id: string) => routes.filter((edge) => edge.from === id).map((edge) => edge.to);
  return routes.filter((edge) => reach(edge.to, next).has(edge.from));
}

export function checkReturns(graph: Graph, dominance: Dominance): Diagnostic[] {
  const residual = edges(graph).filter((edge) => edge.repeat === undefined);
  const looping = closingEdges(residual);
  const back = looping.filter((edge) => dominance.get(edge.from)?.has(edge.to));
  const irreducible = closingEdges(residual.filter((edge) => !back.includes(edge)));
  return [...back, ...irreducible].map((edge) =>
    issue("uncounted-return", graph.pointer("edge:" + edge.from + ":" + edge.outcome)),
  );
}

function reachable(graph: Graph, starts: readonly string[], keep: (edge: Route) => boolean) {
  const kept = edges(graph).filter(keep);
  const next = (id: string) => kept.filter((edge) => edge.from === id).map((edge) => edge.to);
  return new Set(starts.flatMap((start) => [...reach(start, next)]));
}

function writerIssues(
  graph: Graph,
  nodes: ReadonlySet<string>,
  code: "unapproved-writer" | "writer-after-report",
) {
  return Object.entries(graph.revision.assignments)
    .filter(
      ([, a]) => nodes.has(a.node) && graph.revision.roles[a.role].permission === "edit-and-commit",
    )
    .map(([id]) => issue(code, graph.pointer("assignment:" + id)));
}

/** Stops at every requirements step, so what it reaches has a path that skips them all. */
function withoutRequirements(graph: Graph) {
  const { nodes, entry } = graph.revision;
  const scope = new Set(Object.keys(nodes).filter((id) => nodes[id].kind === "requirements"));
  const next = (id: string) => (scope.has(id) ? [] : (graph.successors.get(id) ?? []));
  return reach(entry, next);
}

function ungatedApprovals(graph: Graph) {
  const ungated = withoutRequirements(graph);
  return Object.keys(graph.revision.nodes)
    .filter((id) => graph.revision.nodes[id].kind === "human" && ungated.has(id))
    .map((id) => issue("missing-requirements", graph.pointer("node:" + id)));
}

export function checkGates(graph: Graph): Diagnostic[] {
  const { nodes, entry } = graph.revision;
  const ofKind = (kind: string) => Object.keys(nodes).filter((id) => nodes[id].kind === kind);
  const scopes = [entry, ...ofKind("requirements")];
  const unapproved = reachable(
    graph,
    scopes,
    (edge) => !(nodes[edge.from].kind === "human" && edge.outcome === "approve"),
  );
  const reports = ofKind("summarize");
  const unreported = reachable(
    graph,
    [entry],
    (e) => !reports.includes(e.from) && !reports.includes(e.to),
  );
  const afterReport = reachable(
    graph,
    reports.flatMap((id) => graph.successors.get(id) ?? []),
    () => true,
  );
  return [
    ...(unapproved.has(completed) ? [issue("missing-approval", "/nodes")] : []),
    ...(unreported.has(completed) ? [issue("missing-report", "/nodes")] : []),
    ...writerIssues(graph, unapproved, "unapproved-writer"),
    ...writerIssues(graph, afterReport, "writer-after-report"),
    ...ungatedApprovals(graph),
  ];
}
