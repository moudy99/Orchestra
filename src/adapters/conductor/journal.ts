import { digest } from "../t3/kinds/common.ts";
import { defineOrchestra, type OrchestraHost } from "../t3/orchestra.ts";
import type { Flow, Op } from "../t3/runtime.ts";
import {
  drain,
  localRuntime,
  Stopped,
  Suspended,
  type Labels,
  type Pending,
  type Recorder,
} from "./runtime.ts";

export type Entry = Readonly<{ name: string; value: unknown; at: number }>;
export type Issued = Readonly<{ at: number; task?: string }>;
export type Journal = {
  schema: 1;
  ticket: string;
  startedAt: number;
  entries: Entry[];
  issued: Record<string, Issued>;
  parent?: string;
};

export type ThreadView = Readonly<{
  status: string;
  providerInstanceId: string | null;
  model: string | null;
  runtimeMode: string | null;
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
}>;

export type Target = Readonly<{
  providerInstanceId: string;
  model: string;
  options?: Readonly<Record<string, string>>;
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

const threadModes = new Set(["auto", "full-access"]);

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

function replay(journal: Journal, host: OrchestraHost): Settled {
  const labels: Labels = { title: "", tags: [] };
  const rt = localRuntime(recorder(journal, host.now), labels);
  const definition = defineOrchestra(rt, host) as unknown as Readonly<{ body: Body }>;
  const run = definition.body({ ticket: journal.ticket }, { id: digest(journal.ticket) });
  try {
    const result = drain(run as unknown as Op<unknown>);
    return { outcome: { state: "completed", result }, labels };
  } catch (error) {
    if (error instanceof Suspended)
      return { outcome: { state: "waiting", pending: error.pending }, labels };
    if (error instanceof Stopped)
      return { outcome: { state: "stopped", reason: error.message }, labels };
    throw error;
  }
}

function threadApproval(journal: Journal, pending: readonly Pending[], ports: ConductPorts) {
  const [only] = pending;
  if (pending.length !== 1 || only.kind !== "ask" || only.options.kind !== "scope") return null;
  const data = (only.options.data ?? {}) as Readonly<{ policy?: string; openQuestions?: unknown }>;
  const open = Array.isArray(data.openQuestions) ? data.openQuestions.length : 0;
  if (data.policy !== "follow-thread" || open > 0 || !journal.parent) return null;
  if (journal.issued[only.name]) return null;
  const mode = ports.thread(journal.parent)?.runtimeMode;
  if (!mode || !threadModes.has(mode)) return null;
  const value = { choice: "approve", threadMode: mode, answeredBySession: "thread-mode" };
  return { name: only.name, value: { value } };
}

export function settle(journal: Journal, ports: ConductPorts): Settled {
  for (;;) {
    const settled = replay(journal, ports.host);
    if (settled.outcome.state !== "waiting") return settled;
    const approved = threadApproval(journal, settled.outcome.pending, ports);
    if (approved === null) return settled;
    journal.entries.push({ ...approved, at: ports.host.now() });
  }
}
