import type { LibraryEntry } from "../domain/library.ts";
import type {
  ModelBinding,
  ModelOption,
  NodeSettings,
  Permission,
  WorkflowDocument,
} from "../domain/revision.ts";
import type { LibraryIndex, StoredRevision } from "./library.ts";

export type SnapshotAgent = Readonly<{
  role: string;
  name: string;
  permission: Permission;
  model: ModelBinding | null;
  prompt: string;
  skills: readonly string[];
}>;
export type SnapshotEdge = Readonly<{
  outcome: string;
  to: string;
  repeat?: string;
  limit?: number;
}>;
export type SnapshotNode = Readonly<{
  node: string;
  label: string;
  kind: string;
  agents: readonly string[];
  settings?: NodeSettings;
  edges: readonly SnapshotEdge[];
}>;
export type SnapshotOrchestration = Readonly<{
  id: string;
  name: string;
  revision: number;
  archived: boolean;
  damaged: boolean;
  starter: boolean;
  updatedAt: string;
  approval: "always" | "follow-thread";
  agents: readonly SnapshotAgent[];
  route: readonly SnapshotNode[];
  limits: Readonly<Record<string, number>>;
  budgets: Readonly<Record<string, number>>;
}>;
export type LibrarySnapshot = Readonly<{
  schema: 1;
  generatedAt: string;
  orchestrations: readonly SnapshotOrchestration[];
}>;

function assetText(document: WorkflowDocument) {
  return new Map(document.assets.map((asset) => [asset.id, asset.text]));
}

function agent(
  document: WorkflowDocument,
  text: ReadonlyMap<string, string>,
  id: string,
): SnapshotAgent | undefined {
  const role = document.roles.find((candidate) => candidate.id === id);
  if (!role) return undefined;
  const binding = Object.hasOwn(document.modelSlots, role.model.primary)
    ? document.modelSlots[role.model.primary]
    : null;
  return {
    role: role.id,
    name: role.name,
    permission: role.permission,
    model: binding ? copyBinding(binding) : null,
    prompt: text.get(role.prompt) ?? "",
    skills: [...role.skills],
  };
}

function copyBinding(binding: ModelBinding): ModelBinding {
  const options = binding.options?.map((option: ModelOption) => ({ ...option }));
  return options
    ? { instanceId: binding.instanceId, model: binding.model, options }
    : {
        instanceId: binding.instanceId,
        model: binding.model,
      };
}

function agents(document: WorkflowDocument) {
  const text = assetText(document);
  return document.roles.flatMap((role) => {
    const found = agent(document, text, role.id);
    return found ? [found] : [];
  });
}

function limits(stored: StoredRevision) {
  const charged = new Map(
    stored.graph.repeats.map((repeat) => [
      repeat.from + ":" + repeat.outcome,
      { repeat: repeat.counter, limit: repeat.limit },
    ]),
  );
  return (node: WorkflowDocument["nodes"][number]): SnapshotEdge[] =>
    node.edges.map((edge) => {
      const charge = charged.get(node.id + ":" + edge.outcome);
      return charge
        ? { outcome: edge.outcome, to: edge.to, repeat: charge.repeat, limit: charge.limit }
        : { outcome: edge.outcome, to: edge.to };
    });
}

function route(stored: StoredRevision): SnapshotNode[] {
  const edges = limits(stored);
  return stored.document.nodes.map((node) => ({
    node: node.id,
    label: node.label,
    kind: node.kind,
    agents: node.assignments.map((assignment) => assignment.role),
    ...(node.settings ? { settings: { ...node.settings } } : {}),
    edges: edges(node),
  }));
}

function currentOf(index: LibraryIndex, entry: LibraryEntry) {
  return index.revisions.find(
    (stored) => stored.workflowId === entry.workflowId && stored.revision === entry.currentRevision,
  );
}

function orchestration(
  index: LibraryIndex,
  entry: LibraryEntry,
): SnapshotOrchestration | undefined {
  const stored = currentOf(index, entry);
  if (!stored) return undefined;
  const { document } = stored;
  return {
    id: entry.workflowId,
    name: entry.name,
    revision: entry.currentRevision,
    archived: entry.archived,
    damaged: (index.damaged ?? []).includes(entry.workflowId),
    starter: entry.builtIn,
    updatedAt: entry.updatedAt,
    approval: document.policy.approval,
    agents: agents(document),
    route: route(stored),
    limits: { ...document.limits },
    budgets: { ...document.budgets },
  };
}

/** A projection for the interface: prompts are included, credentials never reach the library. */
export function snapshotOf(index: LibraryIndex, generatedAt: string): LibrarySnapshot {
  const orchestrations = index.entries.flatMap((entry) => {
    const found = orchestration(index, entry);
    return found ? [found] : [];
  });
  return { schema: 1, generatedAt, orchestrations };
}
