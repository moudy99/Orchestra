import { issue, type Diagnostic, type FrozenRevision } from "./revision.ts";

export const completed = "completed";

type Policy = Readonly<{
  report: string | null;
  outcomes: readonly string[];
  members: "none" | "one" | "many";
}>;

export const policies: Readonly<Record<string, Policy>> = {
  requirements: { report: "requirements", outcomes: ["draft"], members: "one" },
  human: { report: null, outcomes: ["approve", "revise"], members: "none" },
  design: { report: "plan", outcomes: ["ready"], members: "one" },
  change: { report: "implementation", outcomes: ["committed"], members: "one" },
  inspect: { report: "review", outcomes: ["reviewed"], members: "one" },
  "score-review": { report: "scores", outcomes: ["fix", "pass"], members: "one" },
  "parallel-tests": { report: "test", outcomes: ["collected"], members: "many" },
  "validate-bugs": { report: "bugs", outcomes: ["fix", "pass"], members: "one" },
  summarize: { report: "final", outcomes: ["published"], members: "one" },
};

export type Graph = Readonly<{
  revision: FrozenRevision;
  successors: ReadonlyMap<string, readonly string[]>;
  pointer: (key: string) => string;
}>;

export function indexGraph(revision: FrozenRevision): Graph {
  const successors = new Map<string, string[]>([[completed, []]]);
  for (const [id, node] of Object.entries(revision.nodes))
    successors.set(id, [...new Set(Object.values(node.edges).map((edge) => edge.to))]);
  const pointer = (key: string) => revision.sourceMap[key] ?? "";
  return { revision, successors, pointer };
}

function checkMembers(graph: Graph, id: string, policy: Policy) {
  const count = graph.revision.nodes[id].assignments.length;
  const valid = { none: count === 0, one: count === 1, many: count > 0 }[policy.members];
  if (valid) return [];
  return [issue("invalid-assignments", graph.pointer("node:" + id))];
}

function checkRoutes(graph: Graph, id: string, policy: Policy) {
  const { edges } = graph.revision.nodes[id];
  const found = policy.outcomes
    .filter((outcome) => !Object.hasOwn(edges, outcome))
    .map(() => issue("missing-route", graph.pointer("node:" + id) + "/edges"));
  for (const [outcome, edge] of Object.entries(edges)) {
    const at = graph.pointer("edge:" + id + ":" + outcome);
    if (!policy.outcomes.includes(outcome)) found.push(issue("unexpected-route", at));
    if (!graph.successors.has(edge.to)) found.push(issue("unknown-target", at));
  }
  return found;
}

export function checkStructure(graph: Graph): Diagnostic[] {
  const { revision } = graph;
  const found: Diagnostic[] = [];
  if (!Object.hasOwn(revision.nodes, revision.entry)) found.push(issue("unknown-entry", "/entry"));
  for (const [id, node] of Object.entries(revision.nodes)) {
    const policy = policies[node.kind];
    if (!policy) {
      found.push(issue("unknown-kind", graph.pointer("node:" + id) + "/kind"));
      continue;
    }
    found.push(...checkMembers(graph, id, policy), ...checkRoutes(graph, id, policy));
  }
  return found;
}

export function reach(start: string, next: (id: string) => readonly string[]) {
  const seen = new Set([start]);
  const queue = [start];
  for (let id = queue.shift(); id !== undefined; id = queue.shift())
    for (const target of next(id)) {
      if (seen.has(target)) continue;
      seen.add(target);
      queue.push(target);
    }
  return seen;
}

function predecessors(graph: Graph) {
  const result = new Map<string, string[]>([...graph.successors.keys()].map((id) => [id, []]));
  for (const [id, targets] of graph.successors)
    for (const target of targets) result.get(target)?.push(id);
  return result;
}

export function checkReachability(graph: Graph): Diagnostic[] {
  const forward = reach(graph.revision.entry, (id) => graph.successors.get(id) ?? []);
  const before = predecessors(graph);
  const backward = reach(completed, (id) => before.get(id) ?? []);
  return Object.keys(graph.revision.nodes).flatMap((id) => {
    const at = graph.pointer("node:" + id);
    if (!forward.has(id)) return [issue("unreachable", at)];
    if (!backward.has(id)) return [issue("no-exit", at)];
    return [];
  });
}

export function dominators(graph: Graph): Map<string, ReadonlySet<string>> {
  const ids = [...reach(graph.revision.entry, (id) => graph.successors.get(id) ?? [])];
  const before = predecessors(graph);
  const all = new Set(ids);
  const result = new Map<string, ReadonlySet<string>>(ids.map((id) => [id, all]));
  result.set(graph.revision.entry, new Set([graph.revision.entry]));
  for (let changed = true; changed;) {
    changed = false;
    for (const id of ids) {
      if (id === graph.revision.entry) continue;
      const sets = (before.get(id) ?? [])
        .filter((p) => all.has(p))
        .map((p) => result.get(p) ?? all);
      const next = new Set([...(sets[0] ?? [])].filter((d) => sets.every((s) => s.has(d))));
      next.add(id);
      if (next.size !== result.get(id)?.size) changed = true;
      result.set(id, next);
    }
  }
  return result;
}

export function checkInputs(graph: Graph, dominance: ReadonlyMap<string, ReadonlySet<string>>) {
  const { revision } = graph;
  return Object.entries(revision.assignments).flatMap(([id, assignment]) =>
    assignment.inputs.flatMap((input) => {
      const at = graph.pointer(["port", id, input.from, input.report].join(":"));
      const producer = revision.nodes[input.from];
      if (!producer || policies[producer.kind]?.report !== input.report)
        return [issue("malformed-input", at)];
      const owners = dominance.get(assignment.node);
      if (!owners) return [];
      if (input.from === assignment.node || !owners.has(input.from))
        return [issue("input-not-guaranteed", at)];
      return [];
    }),
  );
}
