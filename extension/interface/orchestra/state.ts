import * as Schema from "effect/Schema";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import {
  snapshotSchema,
  withModels,
  withNames,
  type AgentModels,
  type AgentNames,
  type Snapshot,
} from "./logic";

export const enabledKey = "orchestra:enabled";
export const defaultKey = "orchestra:default";
export const namesKey = "orchestra:agent-names";
export const modelsKey = "orchestra:agent-models";

export function threadKey(environmentId: string, threadOrDraftId: string) {
  return "orchestra:thread:" + environmentId + ":" + threadOrDraftId;
}

const ThreadEntrySchema = Schema.Struct({
  orchestration: Schema.String,
  revision: Schema.Number,
  ticket: Schema.optionalKey(Schema.String),
  requestSha256: Schema.optionalKey(Schema.String),
  project: Schema.optionalKey(Schema.String),
  startedAt: Schema.optionalKey(Schema.String),
  approved: Schema.optionalKey(Schema.String),
  models: Schema.optionalKey(
    Schema.Record(
      Schema.String,
      Schema.Struct({ instanceId: Schema.String, model: Schema.String }),
    ),
  ),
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
const ModelsSchema = Schema.Record(
  Schema.String,
  Schema.Record(Schema.String, Schema.Struct({ instanceId: Schema.String, model: Schema.String })),
);

export function useAgentModels() {
  return useLocalStorage<AgentModels, AgentModels>(modelsKey, noModels, ModelsSchema);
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
    const read = async () => {
      try {
        const response = await fetch("/orchestra/library.json", { cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const parsed = snapshotSchema(await response.json());
        if (!parsed) throw new Error("shape");
        if (!live) return;
        setSnapshot(parsed);
        setError(null);
      } catch {
        if (live) setError("Orchestra library could not be read");
      }
    };
    void read();
    const onFocus = () => void read();
    window.addEventListener("focus", onFocus);
    const timer = refreshMs === null ? null : window.setInterval(() => void read(), refreshMs);
    return () => {
      live = false;
      window.removeEventListener("focus", onFocus);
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
