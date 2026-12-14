import { completed, reach, type Graph } from "./graph.ts";
import { issue, type Diagnostic } from "./revision.ts";

export const approval = "approval";
export const corrections: readonly string[] = ["reviewFixes", "bugFixes"];
const requiredGates = { human: "missing-approval", summarize: "missing-report" } as const;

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

export function checkReturns(
  graph: Graph,
  dominance: ReadonlyMap<string, ReadonlySet<string>>,
): Diagnostic[] {
  const residual = edges(graph).filter((edge) => edge.repeat === undefined);
  const looping = closingEdges(residual);
  const back = looping.filter((edge) => dominance.get(edge.from)?.has(edge.to));
  const irreducible = closingEdges(residual.filter((edge) => !back.includes(edge)));
  return [...back, ...irreducible].map((edge) =>
    issue("uncounted-return", graph.pointer("edge:" + edge.from + ":" + edge.outcome)),
  );
}

function dominatedBy(
  graph: Graph,
  dominance: ReadonlyMap<string, ReadonlySet<string>>,
  id: string,
  kind: string,
) {
  return [...(dominance.get(id) ?? [])].some((d) => graph.revision.nodes[d]?.kind === kind);
}

export function checkGates(
  graph: Graph,
  dominance: ReadonlyMap<string, ReadonlySet<string>>,
): Diagnostic[] {
  const found = Object.entries(requiredGates)
    .filter(([kind]) => !dominatedBy(graph, dominance, completed, kind))
    .map(([, code]) => issue(code, "/nodes"));
  const { assignments, roles } = graph.revision;
  for (const [id, assignment] of Object.entries(assignments)) {
    if (roles[assignment.role].permission !== "edit-and-commit") continue;
    if (!dominatedBy(graph, dominance, assignment.node, "human"))
      found.push(issue("unapproved-writer", graph.pointer("assignment:" + id)));
  }
  return found;
}

export function checkWriters(graph: Graph): Diagnostic[] {
  const { nodes, assignments, roles } = graph.revision;
  return Object.values(nodes).flatMap((node) => {
    const writers = node.assignments.filter(
      (id) => roles[assignments[id].role].permission === "edit-and-commit",
    );
    if (writers.length < 2) return [];
    return writers.map((id) => issue("overlapping-writers", graph.pointer("assignment:" + id)));
  });
}
