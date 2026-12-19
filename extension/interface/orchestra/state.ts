import { ProviderOptionSelection } from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import {
  snapshotSchema,
  withModels,
  withNames,
  type AgentModels,
  type AgentNames,
  type Snapshot,
} from "./logic";
import { parseRunCatalog, parseRunView, type RunEntry, type RunView } from "./runs";

export const enabledKey = "orchestra:enabled";
export const defaultKey = "orchestra:default";
export const namesKey = "orchestra:agent-names";
export const modelsKey = "orchestra:agent-models";

export function threadKey(environmentId: string, threadOrDraftId: string) {
  return "orchestra:thread:" + environmentId + ":" + threadOrDraftId;
}

const ModelSchema = Schema.Struct({
  instanceId: Schema.String,
  model: Schema.String,
  options: Schema.optionalKey(Schema.Array(ProviderOptionSelection)),
});

const ThreadEntrySchema = Schema.Struct({
  orchestration: Schema.String,
  revision: Schema.Number,
  ticket: Schema.optionalKey(Schema.String),
  requestSha256: Schema.optionalKey(Schema.String),
  project: Schema.optionalKey(Schema.String),
  startedAt: Schema.optionalKey(Schema.String),
  approved: Schema.optionalKey(Schema.String),
  models: Schema.optionalKey(Schema.Record(Schema.String, ModelSchema)),
});

export type StoredThreadEntry = Schema.Schema.Type<typeof ThreadEntrySchema>;

export function useOrchestraEnabled(environmentId: string, threadOrDraftId: string | null) {
  return useLocalStorage<boolean, boolean>(
    enabledKey + ":" + environmentId + ":" + (threadOrDraftId ?? "draft"),
    false,
    Schema.Boolean,
  );
}

export function useDefaultOrchestration() {
  return useLocalStorage<string | null, string | null>(
    defaultKey,
    "full-team",
    Schema.NullOr(Schema.String),
  );
}

export function useThreadOrchestration(environmentId: string, threadOrDraftId: string | null) {
  return useLocalStorage<StoredThreadEntry | null, StoredThreadEntry | null>(
    threadKey(environmentId, threadOrDraftId ?? "draft"),
    null,
    Schema.NullOr(ThreadEntrySchema),
  );
}

const noNames: AgentNames = {};
const NamesSchema = Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.String));

export function useAgentNames() {
  return useLocalStorage<AgentNames, AgentNames>(namesKey, noNames, NamesSchema);
}

const noModels: AgentModels = {};
const ModelsSchema = Schema.Record(Schema.String, Schema.Record(Schema.String, ModelSchema));

export function useAgentModels() {
  return useLocalStorage<AgentModels, AgentModels>(modelsKey, noModels, ModelsSchema);
}

const libraryEvent = "orchestra:library";

export function libraryChanged() {
  window.dispatchEvent(new Event(libraryEvent));
}

export type LibraryState = Readonly<{
  snapshot: Snapshot | null;
  error: string | null;
  reload: () => void;
}>;

export function useLibrary(refreshMs: number | null): LibraryState {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let live = true;
    let seen: string | null = null;
    const read = async () => {
      try {
        const response = await fetch("/orchestra/library.json", { cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const text = await response.text();
        const parsed = text === seen ? null : snapshotSchema(JSON.parse(text));
        if (text !== seen && !parsed) throw new Error("shape");
        if (!live) return;
        seen = text;
        if (parsed) setSnapshot(parsed);
        setError(null);
      } catch {
        if (live) setError("Orchestra library could not be read");
      }
    };
    void read();
    const onFocus = () => void read();
    window.addEventListener("focus", onFocus);
    window.addEventListener(libraryEvent, onFocus);
    const timer = refreshMs === null ? null : window.setInterval(() => void read(), refreshMs);
    return () => {
      live = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(libraryEvent, onFocus);
      if (timer !== null) window.clearInterval(timer);
    };
  }, [refreshMs, nonce]);

  const [names] = useAgentNames();
  const [models] = useAgentModels();
  const named = useMemo(
    () => withNames(withModels(snapshot, models), names),
    [snapshot, models, names],
  );
  return { snapshot: named, error, reload };
}

function parsed<A>(text: string, parse: (value: unknown) => A | null) {
  try {
    return parse(JSON.parse(text));
  } catch {
    return null;
  }
}

function usePublished<A>(
  path: string | null,
  parse: (value: unknown) => A | null,
  refreshMs: number,
) {
  const [read, setRead] = useState<Readonly<{ path: string; value: A }> | null>(null);

  useEffect(() => {
    if (path === null) return;
    let live = true;
    let seen: string | null = null;
    const load = async () => {
      const text = await fetch(path, { cache: "no-store" })
        .then((response) => (response.ok ? response.text() : null))
        .catch(() => null);
      if (!live || text === null || text === seen) return;
      const value = parsed(text, parse);
      if (value === null) return;
      seen = text;
      setRead({ path, value });
    };
    void load();
    const timer = window.setInterval(() => void load(), refreshMs);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [path, parse, refreshMs]);

  return read !== null && read.path === path ? read.value : null;
}

const noRuns: readonly RunEntry[] = [];

const sharedRuns = {
  catalog: null as ReturnType<typeof parseRunCatalog>,
  seen: null as string | null,
  listeners: new Set<() => void>(),
  stop: null as (() => void) | null,
  latest: 0,
};

async function loadSharedRuns() {
  const request = ++sharedRuns.latest;
  const text = await fetch("/orchestra/runs.json", { cache: "no-store" })
    .then((response) => (response.ok ? response.text() : null))
    .catch(() => null);
  if (request !== sharedRuns.latest || text === null || text === sharedRuns.seen) return;
  const catalog = parsed(text, parseRunCatalog);
  if (catalog === null) return;
  sharedRuns.seen = text;
  sharedRuns.catalog = catalog;
  for (const listener of sharedRuns.listeners) listener();
}

function subscribeSharedRuns(listener: () => void) {
  sharedRuns.listeners.add(listener);
  if (sharedRuns.stop === null) {
    const load = () => void loadSharedRuns();
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "hidden") load();
    }, 2000);
    window.addEventListener("focus", load);
    sharedRuns.stop = () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }
  return () => {
    sharedRuns.listeners.delete(listener);
    if (sharedRuns.listeners.size > 0 || sharedRuns.stop === null) return;
    sharedRuns.stop();
    sharedRuns.stop = null;
  };
}

export function useSharedRunIndex(): readonly RunEntry[] {
  return useRunCatalog()?.runs ?? noRuns;
}

export function useRunCatalog() {
  return useSyncExternalStore(
    subscribeSharedRuns,
    () => sharedRuns.catalog,
    () => null,
  );
}

export function useRunView(ticket: string | null, refreshMs: number): RunView | null {
  const path = ticket === null ? null : "/orchestra/runs/" + encodeURIComponent(ticket) + ".json";
  return usePublished(path, parseRunView, refreshMs);
}
