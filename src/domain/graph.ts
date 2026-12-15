import {
  defaultFixAbove,
  issue,
  type Diagnostic,
  type FrozenAssignment,
  type FrozenRevision,
  type Input,
  type Permission,
  permissionRank,
} from "./revision.ts";

export const completed = "completed";

type Policy = Readonly<{
  report: string | null;
  outcomes: readonly string[];
  members: "none" | "one" | "many";
  ceiling: Permission;
}>;

const read = "read-only";
export const policies: Readonly<Record<string, Policy>> = {
  requirements: { report: "requirements", outcomes: ["draft"], members: "one", ceiling: read },
  human: { report: null, outcomes: ["approve", "revise"], members: "none", ceiling: read },
  design: { report: "plan", outcomes: ["ready"], members: "one", ceiling: read },
  change: {
    report: "implementation",
    outcomes: ["committed"],
    members: "one",
    ceiling: "edit-and-commit",
  },
  inspect: { report: "review", outcomes: ["reviewed"], members: "one", ceiling: read },
  "score-review": { report: "scores", outcomes: ["fix", "pass"], members: "one", ceiling: read },
  "parallel-tests": {
    report: "test",
    outcomes: ["collected"],
    members: "many",
    ceiling: "isolated-test",
  },
  "validate-bugs": { report: "bugs", outcomes: ["fix", "pass"], members: "one", ceiling: read },
  summarize: { report: "final", outcomes: ["published"], members: "one", ceiling: read },
  task: { report: "task", outcomes: ["done", "fix"], members: "one", ceiling: read },
};
const headBound = new Set(["implementation", "review", "scores", "test", "bugs", "task"]);

export function policyOf(kind: string): Policy | undefined {
  return Object.hasOwn(policies, kind) ? policies[kind] : undefined;
}

export function fixAbove(revision: FrozenRevision, node: string) {
  return revision.nodes[node]?.settings?.fixAbove ?? defaultFixAbove;
}

export function writes(revision: FrozenRevision, node: string) {
  const { assignments, roles } = revision;
  return revision.nodes[node].assignments.some(
    (id) => roles[assignments[id].role].permission === "edit-and-commit",
  );
}

export type Dominance = ReadonlyMap<string, ReadonlySet<string>>;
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
  const found = valid ? [] : [issue("invalid-assignments", graph.pointer("node:" + id))];
  const { assignments, roles } = graph.revision;
  for (const assignment of graph.revision.nodes[id].assignments)
    if (
      permissionRank[roles[assignments[assignment].role].permission] >
      permissionRank[policy.ceiling]
    )
      found.push(issue("invalid-permission", graph.pointer("assignment:" + assignment)));
  return found;
}

function checkRoutes(graph: Graph, id: string, policy: Policy) {
  const { edges } = graph.revision.nodes[id];
  const found: Diagnostic[] = policy.outcomes
    .filter((outcome) => !Object.hasOwn(edges, outcome))
    .map((outcome) => ({
      ...issue("missing-route", graph.pointer("node:" + id) + "/edges"),
      outcome,
    }));
  for (const [outcome, edge] of Object.entries(edges)) {
    const at = graph.pointer("edge:" + id + ":" + outcome);
    if (!policy.outcomes.includes(outcome)) found.push(issue("unexpected-route", at));
    if (!graph.successors.has(edge.to)) found.push(issue("unknown-target", at));
  }
  return found;
}

function checkSettings(graph: Graph, id: string, kind: string) {
  if (!graph.revision.nodes[id].settings) return [];
  if (kind === "score-review") return [];
  return [issue("invalid-setting", graph.pointer("node:" + id) + "/settings")];
}

export function checkStructure(graph: Graph): Diagnostic[] {
  const { revision } = graph;
  const found: Diagnostic[] = [];
  if (!Object.hasOwn(revision.nodes, revision.entry)) found.push(issue("unknown-entry", "/entry"));
  for (const [id, node] of Object.entries(revision.nodes)) {
    const policy = policyOf(node.kind);
    if (!policy) {
      found.push(issue("unknown-kind", graph.pointer("node:" + id) + "/kind"));
      continue;
    }
    found.push(
      ...checkMembers(graph, id, policy),
      ...checkRoutes(graph, id, policy),
      ...checkSettings(graph, id, node.kind),
    );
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

function avoiding(graph: Graph, blocked: string) {
  return (id: string) => (graph.successors.get(id) ?? []).filter((target) => target !== blocked);
}

function stale(graph: Graph, producer: string, consumer: string) {
  const next = avoiding(graph, producer);
  return [...reach(producer, next)].some(
    (writer) =>
      writer !== producer &&
      writer !== completed &&
      writes(graph.revision, writer) &&
      next(writer).some((after) => reach(after, next).has(consumer)),
  );
}

function checkInput(
  graph: Graph,
  dominance: Dominance,
  assignment: FrozenAssignment,
  input: Input,
) {
  const producer = graph.revision.nodes[input.from];
  if (!producer || policyOf(producer.kind)?.report !== input.report) return "malformed-input";
  const owners = dominance.get(assignment.node);
  if (!owners) return undefined;
  if (input.from === assignment.node || !owners.has(input.from)) return "input-not-guaranteed";
  if (headBound.has(input.report) && stale(graph, input.from, assignment.node))
    return "stale-input";
  return undefined;
}

export function checkInputs(graph: Graph, dominance: Dominance) {
  return Object.entries(graph.revision.assignments).flatMap(([id, assignment]) =>
    assignment.inputs.flatMap((input) => {
      const code = checkInput(graph, dominance, assignment, input);
      if (!code) return [];
      return [issue(code, graph.pointer(["port", id, input.from, input.report].join(":")))];
    }),
  );
}
