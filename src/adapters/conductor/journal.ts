import { digest } from "../t3/kinds/common.ts";
import { defineOrchestra, type OrchestraHost } from "../t3/orchestra.ts";
import type { AgentModel, Flow, Op } from "../t3/runtime.ts";
import {
  drain,
  localRuntime,
  Stopped,
  Suspended,
  type Labels,
  type Pending,
  type Recorder,
} from "./runtime.ts";
import type { RunView } from "./view.ts";

export type Entry = Readonly<{ name: string; value: unknown; at: number }>;
export type Issued = Readonly<{
  at: number;
  task?: string;
  title?: string;
  role?: string;
  node?: string;
  model?: AgentModel;
}>;
export type Journal = {
  schema: 1;
  ticket: string;
  startedAt: number;
  entries: Entry[];
  issued: Record<string, Issued>;
  parent?: string;
  stopped?: Readonly<{ at: number; reason: string }>;
};

export type ThreadView = Readonly<{
  status: string;
  providerInstanceId: string | null;
  model: string | null;
  parentThreadId: string | null;
  relationship: string | null;
  task: string;
  text: string;
}>;

export type ConductPorts = Readonly<{
  host: OrchestraHost;
  load: (ticket: string) => Journal | undefined;
  save: (journal: Journal) => void;
  writeTask: (ticket: string, step: string, text: string) => string;
  thread: (id: string) => ThreadView | undefined;
  publish?: (view: RunView) => void;
}>;

export type Target = Readonly<{
  providerInstanceId: string;
  model: string;
  options?: Readonly<Record<string, string | boolean>>;
}>;
export type Choice = Readonly<{ value: string; description: string; requireReason?: boolean }>;
export type Delegate = Readonly<{
  do: "delegate";
  step: string;
  title: string;
  task: string;
  target?: Target;
  runtimeMode?: string;
  isolation?: "worktree";
}>;
export type Ask = Readonly<{
  do: "ask";
  step: string;
  title: string;
  body: string;
  choices: readonly Choice[];
  questions?: readonly string[];
}>;
export type Instruction = Delegate | Ask;
export type Head = Readonly<{ ok: true; ticket: string; title: string }>;
export type Reply =
  | (Head &
      Readonly<{ state: "waiting"; next: readonly Instruction[]; running: readonly Delegate[] }>)
  | (Head & Readonly<{ state: "completed"; result: unknown }>)
  | (Head & Readonly<{ state: "stopped"; reason: string }>)
  | Readonly<{ ok: false; reason: string; message: string }>;
export type Refused = Readonly<{ refusal: Reply }>;

export type Outcome =
  | Readonly<{ state: "waiting"; pending: readonly Pending[] }>
  | Readonly<{ state: "completed"; result: unknown }>
  | Readonly<{ state: "stopped"; reason: string }>;
export type Settled = Readonly<{ outcome: Outcome; labels: Labels }>;
type Body = (payload: Readonly<{ ticket: string }>, run: Readonly<{ id: string }>) => Flow<unknown>;

export function refuse(reason: string, message: string): Reply {
  return { ok: false, reason, message };
}

function recorder(journal: Journal, now: () => number): Recorder {
  const known = new Map(journal.entries.map((entry) => [entry.name, entry.value]));
  return {
    has: (name) => known.has(name),
    get: (name) => structuredClone(known.get(name)),
    put: (name, value) => {
      const stored: unknown = JSON.parse(JSON.stringify(value ?? null));
      known.set(name, stored);
      journal.entries.push({ name, value: stored, at: now() });
      return structuredClone(stored);
    },
  };
}

export function settle(journal: Journal, host: OrchestraHost): Settled {
  const labels: Labels = { title: "", tags: [] };
  const rt = localRuntime(recorder(journal, host.now), labels);
  const definition = defineOrchestra(rt, host) as unknown as Readonly<{ body: Body }>;
  const run = definition.body({ ticket: journal.ticket }, { id: digest(journal.ticket) });
  try {
    const result = drain(run as unknown as Op<unknown>);
    return { outcome: { state: "completed", result }, labels };
  } catch (error) {
    if (error instanceof Suspended && journal.stopped)
      return { outcome: { state: "stopped", reason: journal.stopped.reason }, labels };
    if (error instanceof Suspended)
      return { outcome: { state: "waiting", pending: error.pending }, labels };
    if (error instanceof Stopped)
      return { outcome: { state: "stopped", reason: error.message }, labels };
    throw error;
  }
}
