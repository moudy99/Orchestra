import type {
  Assignment,
  ModelChoice,
  Node,
  Permission,
  WorkflowDocument,
} from "../../domain/revision.ts";

type Mutable<T> = {
  -readonly [K in keyof T]: NonNullable<T[K]> extends object
    ? Mutable<NonNullable<T[K]>> | Extract<T[K], undefined>
    : T[K];
};
type Draft = Mutable<WorkflowDocument>;
type Point = Readonly<{ x: number; y: number }>;

export type Action =
  | Readonly<{ type: "select"; id: string | null }>
  | Readonly<{ type: "rename-role"; role: string; name: string }>
  | Readonly<{ type: "set-prompt"; role: string; text: string }>
  | Readonly<{ type: "set-skills"; role: string; skills: readonly string[] }>
  | Readonly<{ type: "set-permission"; role: string; permission: Permission }>
  | Readonly<{ type: "override"; assignment: string; model: ModelChoice }>
  | Readonly<{ type: "reset-override"; assignment: string }>
  | Readonly<{ type: "add-alternate"; assignment: string; slot: string }>
  | Readonly<{ type: "move-alternate"; assignment: string; from: number; to: number }>
  | Readonly<{ type: "add-step"; node: Node; at: Point }>
  | Readonly<{ type: "remove-step"; node: string }>
  | Readonly<{ type: "connect"; from: string; outcome: string; to: string; repeat?: string }>
  | Readonly<{ type: "disconnect"; from: string; outcome: string }>
  | Readonly<{ type: "add-assignment"; node: string; assignment: Assignment }>
  | Readonly<{ type: "move"; node: string; at: Point }>
  | Readonly<{ type: "undo" }>
  | Readonly<{ type: "redo" }>;
export type EditError = "unknown-element" | "duplicate-id" | "duplicate-alternate" | "invalid-move";
type Snapshot = Readonly<{ document: WorkflowDocument; selected: string | null }>;
export type EditorState = Readonly<
  Snapshot & { past: readonly Snapshot[]; future: readonly Snapshot[]; error?: EditError }
>;
type Outcome = Readonly<{ selected: string | null }> | Readonly<{ error: EditError }>;
type Edit = (draft: Draft) => Outcome;

const historyLimit = 100;
const done = (selected: string | null): Outcome => ({ selected });
const fail = (error: EditError): Outcome => ({ error });

export function openEditor(document: WorkflowDocument): EditorState {
  return { document, selected: null, past: [], future: [] };
}

function step(draft: Draft, id: string) {
  return draft.nodes.find((node) => node.id === id);
}

function assignmentOf(draft: Draft, id: string) {
  for (const node of draft.nodes) {
    const assignment = node.assignments.find((a) => a.id === id);
    if (assignment) return { node, assignment };
  }
  return undefined;
}

function roleEdit(id: string, change: (role: Draft["roles"][number], draft: Draft) => void): Edit {
  return (draft) => {
    const role = draft.roles.find((r) => r.id === id);
    if (!role) return fail("unknown-element");
    change(role, draft);
    return done(id);
  };
}

function modelEdit(
  id: string,
  change: (model: Mutable<ModelChoice>) => EditError | undefined,
): Edit {
  return (draft) => {
    const found = assignmentOf(draft, id);
    const role = found && draft.roles.find((r) => r.id === found.assignment.role);
    if (!found || !role) return fail("unknown-element");
    const model = found.assignment.model ?? structuredClone(role.model);
    const error = change(model);
    if (error) return fail(error);
    found.assignment.model = model;
    return done(found.node.id);
  };
}

function freeAsset(draft: Draft, role: string) {
  const ids = new Set(draft.assets.map((a) => a.id));
  const paths = new Set(draft.assets.map((a) => a.path.toLowerCase()));
  for (let n = 1; ; n++) {
    const id = role + "/prompt-" + n;
    const path = "prompts/" + role + "-" + n + ".md";
    if (!ids.has(id) && !paths.has(path)) return { id, path };
  }
}

function setPrompt(id: string, text: string): Edit {
  return roleEdit(id, (role, draft) => {
    const asset = draft.assets.find((a) => a.id === role.prompt);
    if (!asset) return;
    if (draft.roles.filter((r) => r.prompt === asset.id).length === 1) {
      asset.text = text;
      return;
    }
    const copy = { ...freeAsset(draft, role.id), text };
    draft.assets.push(asset.requires ? { ...copy, requires: asset.requires } : copy);
    role.prompt = copy.id;
  });
}

function addAlternate(id: string, slot: string): Edit {
  return modelEdit(id, (model) => {
    if (model.primary === slot || model.fallbacks.includes(slot)) return "duplicate-alternate";
    model.fallbacks.push(slot);
    return undefined;
  });
}

function moveAlternate(id: string, from: number, to: number): Edit {
  return modelEdit(id, (model) => {
    const size = model.fallbacks.length;
    if (![from, to].every((i) => Number.isInteger(i) && i >= 0 && i < size)) return "invalid-move";
    const [slot] = model.fallbacks.splice(from, 1);
    model.fallbacks.splice(to, 0, slot);
    return undefined;
  });
}

function resetOverride(id: string): Edit {
  return (draft) => {
    const found = assignmentOf(draft, id);
    if (!found) return fail("unknown-element");
    delete found.assignment.model;
    return done(found.node.id);
  };
}

function addStep(node: Node, at: Point): Edit {
  return (draft) => {
    const ids = new Set(draft.nodes.flatMap((n) => [n.id, ...n.assignments.map((a) => a.id)]));
    if ([node.id, ...node.assignments.map((a) => a.id)].some((id) => ids.has(id)))
      return fail("duplicate-id");
    draft.nodes.push(structuredClone(node) as Draft["nodes"][number]);
    draft.layout[node.id] = { ...at };
    return done(node.id);
  };
}

function removeStep(id: string): Edit {
  return (draft) => {
    if (!step(draft, id)) return fail("unknown-element");
    draft.nodes = draft.nodes.filter((node) => node.id !== id);
    for (const node of draft.nodes) node.edges = node.edges.filter((edge) => edge.to !== id);
    draft.layout = Object.fromEntries(Object.entries(draft.layout).filter(([key]) => key !== id));
    return done(null);
  };
}

function connect(from: string, outcome: string, to: string, repeat?: string): Edit {
  return (draft) => {
    const node = step(draft, from);
    if (!node) return fail("unknown-element");
    const edge = repeat ? { outcome, to, repeat } : { outcome, to };
    node.edges = [...node.edges.filter((e) => e.outcome !== outcome), edge];
    return done(from);
  };
}

function disconnect(from: string, outcome: string): Edit {
  return (draft) => {
    const node = step(draft, from);
    if (!node?.edges.some((e) => e.outcome === outcome)) return fail("unknown-element");
    node.edges = node.edges.filter((e) => e.outcome !== outcome);
    return done(from);
  };
}

function addAssignment(id: string, assignment: Assignment): Edit {
  return (draft) => {
    const node = step(draft, id);
    if (!node) return fail("unknown-element");
    if (assignmentOf(draft, assignment.id)) return fail("duplicate-id");
    node.assignments.push(
      structuredClone(assignment) as Draft["nodes"][number]["assignments"][number],
    );
    return done(id);
  };
}

function move(id: string, at: Point): Edit {
  return (draft) => {
    if (!step(draft, id)) return fail("unknown-element");
    draft.layout[id] = { ...at };
    return done(id);
  };
}

type EditAction = Exclude<Action, { type: "select" | "undo" | "redo" }>;

const edits: { [K in EditAction["type"]]: (action: Extract<EditAction, { type: K }>) => Edit } = {
  "rename-role": (a) => roleEdit(a.role, (role) => (role.name = a.name)),
  "set-prompt": (a) => setPrompt(a.role, a.text),
  "set-skills": (a) => roleEdit(a.role, (role) => (role.skills = [...a.skills])),
  "set-permission": (a) => roleEdit(a.role, (role) => (role.permission = a.permission)),
  override: (a) =>
    modelEdit(a.assignment, (model) => {
      Object.assign(model, structuredClone(a.model));
      return undefined;
    }),
  "reset-override": (a) => resetOverride(a.assignment),
  "add-alternate": (a) => addAlternate(a.assignment, a.slot),
  "move-alternate": (a) => moveAlternate(a.assignment, a.from, a.to),
  "add-step": (a) => addStep(a.node, a.at),
  "remove-step": (a) => removeStep(a.node),
  connect: (a) => connect(a.from, a.outcome, a.to, a.repeat),
  disconnect: (a) => disconnect(a.from, a.outcome),
  "add-assignment": (a) => addAssignment(a.node, a.assignment),
  move: (a) => move(a.node, a.at),
};

function travel(state: EditorState, back: boolean): EditorState {
  const from = back ? state.past : state.future;
  const target = from.at(-1);
  if (!target) return { ...state, error: undefined };
  const current = { document: state.document, selected: state.selected };
  const rest = from.slice(0, -1);
  return back
    ? { ...target, past: rest, future: [...state.future, current] }
    : { ...target, past: [...state.past, current], future: rest };
}

export function reduce(state: EditorState, action: Action): EditorState {
  if (action.type === "undo" || action.type === "redo")
    return travel(state, action.type === "undo");
  if (action.type === "select") return { ...state, selected: action.id, error: undefined };
  const draft = structuredClone(state.document) as Draft;
  const edit = (edits[action.type] as (a: EditAction) => Edit)(action);
  const outcome = edit(draft);
  if ("error" in outcome) return { ...state, error: outcome.error };
  const { selected } = outcome;
  if (JSON.stringify(draft) === JSON.stringify(state.document))
    return { ...state, selected, error: undefined };
  const current = { document: state.document, selected: state.selected };
  return {
    document: draft,
    selected,
    past: [...state.past, current].slice(-historyLimit),
    future: [],
  };
}

export type Target = Readonly<{
  node?: string;
  assignment?: string;
  outcome?: string;
  role?: string;
}>;

export function locate(
  document: WorkflowDocument,
  diagnostic: Readonly<{ path: string; outcome?: string }>,
): Target {
  const [, kind, index, child, childIndex] = diagnostic.path.split("/");
  if (kind === "roles") return { role: document.roles[Number(index)]?.id };
  if (kind !== "nodes" || index === undefined) return {};
  const node = document.nodes[Number(index)];
  if (!node) return {};
  if (child === "edges" && childIndex !== undefined)
    return { node: node.id, outcome: node.edges[Number(childIndex)]?.outcome };
  if (child === "assignments" && childIndex !== undefined)
    return { node: node.id, assignment: node.assignments[Number(childIndex)]?.id };
  return diagnostic.outcome ? { node: node.id, outcome: diagnostic.outcome } : { node: node.id };
}
