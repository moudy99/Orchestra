import {
  checkInputs,
  checkReachability,
  checkStructure,
  dominators,
  indexGraph,
} from "../domain/graph.ts";
import {
  checkGates,
  corrections,
  checkRepeats,
  checkReturns,
  checkWriters,
  type Repeat,
} from "../domain/graph-safety.ts";
import {
  freezeRevision,
  type Diagnostic,
  type FrozenRevision,
  type Input,
  type ModelChoice,
  type WorkflowDocument,
} from "../domain/revision.ts";

export type CompiledGraph = Readonly<{
  entryId: string;
  executionDigest: string;
  nodes: Readonly<Record<string, Readonly<{ kind: string; assignments: readonly string[] }>>>;
  ports: Readonly<Record<string, readonly Input[]>>;
  bindings: Readonly<Record<string, ModelChoice>>;
  conditions: Readonly<Record<string, Readonly<Record<string, string>>>>;
  joins: Readonly<Record<string, readonly string[]>>;
  repeats: readonly Repeat[];
  budgets: Readonly<Record<string, number>>;
  sourceMap: Readonly<Record<string, string>>;
}>;
export type Compiled =
  | Readonly<{ ok: true; revision: FrozenRevision; graph: CompiledGraph }>
  | Readonly<{ ok: false; diagnostics: readonly Diagnostic[] }>;

function emit(revision: FrozenRevision, repeats: readonly Repeat[]): CompiledGraph {
  const nodes = Object.entries(revision.nodes);
  const assignments = Object.entries(revision.assignments);
  return {
    entryId: revision.entry,
    executionDigest: revision.executionDigest,
    nodes: Object.fromEntries(
      nodes.map(([id, { kind, assignments }]) => [id, { kind, assignments }]),
    ),
    ports: Object.fromEntries(assignments.map(([id, a]) => [id, a.inputs])),
    bindings: Object.fromEntries(assignments.map(([id, a]) => [id, a.model])),
    conditions: Object.fromEntries(
      nodes.map(([id, node]) => [
        id,
        Object.fromEntries(Object.entries(node.edges).map(([outcome, edge]) => [outcome, edge.to])),
      ]),
    ),
    joins: Object.fromEntries(
      nodes
        .filter(([, node]) => node.assignments.length > 1)
        .map(([id, node]) => [id, node.assignments]),
    ),
    repeats,
    budgets: {
      ...revision.budgets,
      ...Object.fromEntries(corrections.map((name) => [name, revision.limits[name]])),
      maxSteps: revision.limits.maxSteps,
    },
    sourceMap: revision.sourceMap,
  };
}

export function compileRevision(revision: FrozenRevision): Compiled {
  const graph = indexGraph(revision);
  const structure = checkStructure(graph);
  if (structure.length) return { ok: false, diagnostics: structure };
  const dominance = dominators(graph);
  const { repeats, diagnostics } = checkRepeats(graph);
  const found = [
    ...checkReachability(graph),
    ...checkInputs(graph, dominance),
    ...diagnostics,
    ...checkReturns(graph, dominance),
    ...checkGates(graph, dominance),
    ...checkWriters(graph),
  ];
  return found.length
    ? { ok: false, diagnostics: found }
    : { ok: true, revision, graph: emit(revision, repeats) };
}

export function compileWorkflow(
  document: WorkflowDocument,
  hash: (text: string) => string,
): Compiled {
  const frozen = freezeRevision(document, hash);
  return frozen.ok ? compileRevision(frozen.revision) : frozen;
}
