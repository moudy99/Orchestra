export type Scope = Readonly<{ projectId: string; threadId: string }>;
export type Selection = Readonly<{ workflowId: string; revision: number }>;
export type ComposerEntry = Readonly<{
  mode: "off" | "choosing" | "ready";
  selection?: Selection;
  before?: ComposerEntry;
}>;
export type ComposerModes = Readonly<{
  entries: Readonly<Record<string, ComposerEntry>>;
  picker?: Scope;
  error?: "stale-scope";
}>;
export type ComposerAction =
  | Readonly<{ type: "open"; scope: Scope }>
  | Readonly<{ type: "choose"; scope: Scope; selection: Selection }>
  | Readonly<{ type: "dismiss"; scope: Scope }>
  | Readonly<{ type: "off"; scope: Scope }>;

const off: ComposerEntry = { mode: "off" };

function keyOf(scope: Scope) {
  return JSON.stringify([scope.projectId, scope.threadId]);
}

export function modeOf(state: ComposerModes, scope: Scope): ComposerEntry {
  return Object.hasOwn(state.entries, keyOf(scope)) ? state.entries[keyOf(scope)] : off;
}

function put(state: ComposerModes, scope: Scope, entry: ComposerEntry | undefined) {
  const key = keyOf(scope);
  const rest = Object.entries(state.entries).filter(([k]) => k !== key);
  return Object.fromEntries(entry && entry.mode !== "off" ? [...rest, [key, entry]] : rest);
}

function picking(state: ComposerModes, scope: Scope) {
  return state.picker !== undefined && keyOf(state.picker) === keyOf(scope);
}

export function reduceComposer(state: ComposerModes, action: ComposerAction): ComposerModes {
  const current = modeOf(state, action.scope);
  const stale = { ...state, error: "stale-scope" } as const;
  switch (action.type) {
    case "open": {
      if (picking(state, action.scope)) return { entries: state.entries, picker: state.picker };
      const base = state.picker
        ? reduceComposer(state, { type: "dismiss", scope: state.picker })
        : state;
      const prior = modeOf(base, action.scope);
      return {
        entries: put(base, action.scope, { ...prior, mode: "choosing", before: prior }),
        picker: action.scope,
      };
    }
    case "choose":
      if (!picking(state, action.scope)) return stale;
      return { entries: put(state, action.scope, { mode: "ready", selection: action.selection }) };
    case "dismiss":
      if (!picking(state, action.scope)) return stale;
      return { entries: put(state, action.scope, current.before) };
    case "off":
      return {
        entries: put(state, action.scope, undefined),
        ...(state.picker && !picking(state, action.scope) ? { picker: state.picker } : {}),
      };
  }
}
