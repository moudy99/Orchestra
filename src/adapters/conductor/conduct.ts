import { digest } from "../t3/kinds/common.ts";
import { defineOrchestra, type OrchestraHost } from "../t3/orchestra.ts";
import { ticketName } from "../t3/requests.ts";
import type { AgentModel, Fields, Flow, Op } from "../t3/runtime.ts";
import {
  drain,
  localRuntime,
  Stopped,
  Suspended,
  type Labels,
  type Pending,
  type Recorder,
} from "./runtime.ts";
import { describeShape, extractJson, shapeMismatch, type Shape } from "./shape.ts";

export type Entry = Readonly<{ name: string; value: unknown; at: number }>;
export type Journal = {
  schema: 1;
  ticket: string;
  startedAt: number;
  entries: Entry[];
  issued: Record<string, number>;
};

export type ThreadView = Readonly<{
  status: string;
  providerInstanceId: string | null;
  model: string | null;
  parentThreadId: string | null;
  relationship: string | null;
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
export type Instruction =
  | Readonly<{
      do: "delegate";
      step: string;
      title: string;
      task: string;
      target?: Target;
      runtimeMode?: string;
      isolation?: "worktree";
    }>
  | Readonly<{
      do: "ask";
      step: string;
      title: string;
      body: string;
      choices: readonly Choice[];
    }>;
type Head = Readonly<{ ok: true; ticket: string; title: string }>;
export type Reply =
  | (Head & Readonly<{ state: "waiting"; next: readonly Instruction[] }>)
  | (Head & Readonly<{ state: "completed"; result: unknown }>)
  | (Head & Readonly<{ state: "stopped"; reason: string }>)
  | Readonly<{ ok: false; reason: string; message: string }>;

type Outcome =
  | Readonly<{ state: "waiting"; pending: readonly Pending[] }>
  | Readonly<{ state: "completed"; result: unknown }>
  | Readonly<{ state: "stopped"; reason: string }>;
type Settled = Readonly<{ outcome: Outcome; labels: Labels }>;
type Token = Readonly<{
  id: string;
  title?: string;
  runtimeMode?: string;
  model?: AgentModel;
  workspace?: unknown;
}>;
type Body = (payload: Readonly<{ ticket: string }>, run: Readonly<{ id: string }>) => Flow<unknown>;

const failedStates = new Set(["failed", "cancelled", "canceled", "interrupted", "stopped"]);
const threadModes = new Set(["auto", "full-access"]);
const finishRule = [
  "## How to finish",
  "You are one agent of an Orchestra run, started as a subagent. A program reads your final reply, so end with one JSON object and nothing after it: no closing remarks and no code fence.",
  "Do not start subagents of your own, and do not ask what to do next.",
  "The JSON must have this structure:",
].join("\n\n");

function refuse(reason: string, message: string): Reply {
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

function intakeOf(journal: Journal) {
  const found = journal.entries.find((entry) => entry.name === "intake")?.value;
  return (found ?? {}) as Readonly<{ runtimeMode?: string; threadId?: string }>;
}

function threadApproval(journal: Journal, pending: readonly Pending[]) {
  const [only] = pending;
  if (pending.length !== 1 || only.kind !== "ask" || only.options.kind !== "scope") return null;
  const data = (only.options.data ?? {}) as Readonly<{ policy?: string; openQuestions?: unknown }>;
  const open = Array.isArray(data.openQuestions) ? data.openQuestions.length : 0;
  const mode = intakeOf(journal).runtimeMode;
  if (data.policy !== "follow-thread" || open > 0 || !mode || !threadModes.has(mode)) return null;
  const value = { choice: "approve", threadMode: mode, answeredBySession: "thread-mode" };
  return { name: only.name, value: { value } };
}

function settle(journal: Journal, host: OrchestraHost): Settled {
  for (;;) {
    const settled = replay(journal, host);
    if (settled.outcome.state !== "waiting") return settled;
    const approved = threadApproval(journal, settled.outcome.pending);
    if (approved === null) return settled;
    journal.entries.push({ ...approved, at: host.now() });
  }
}

function fieldsOf(pending: Pending): Fields {
  const token = pending.options.thread as Token | undefined;
  return token === undefined ? pending.options : { ...token, ...pending.options };
}

function targetOf(model: AgentModel | undefined): Target | undefined {
  if (!model) return undefined;
  const options = Object.fromEntries((model.options ?? []).map((item) => [item.id, item.value]));
  return {
    providerInstanceId: model.instanceId,
    model: model.model,
    ...(Object.keys(options).length > 0 ? { options } : {}),
  };
}

function taskText(pending: Pending) {
  const earlier = (pending.options.thread as Token | undefined)?.id;
  const note = earlier
    ? "\n\nAn earlier pass of this role ran in thread " +
      earlier +
      ". You have no memory of it: everything you need is in this file and in the project."
    : "";
  const shape = describeShape(pending.options.returns as Shape);
  return String(pending.options.brief) + note + "\n\n" + finishRule + "\n\n" + shape + "\n";
}

type Named = Readonly<{ id: string; name?: string }>;

function agentTitle(journal: Journal, step: string, given: string) {
  const stored = journal.entries.find((entry) => entry.name === "library")?.value;
  if (typeof stored !== "string" || !stored) return given;
  const { document } = JSON.parse(stored) as Readonly<{
    document: Readonly<{ roles: readonly Named[]; nodes: readonly Named[] }>;
  }>;
  const role = document.roles.find((item) => item.id === given.split(" · ")[0]);
  const node = document.nodes
    .map((item) => item.id)
    .sort((left, right) => right.length - left.length)
    .find((id) => step.startsWith("n-" + id + "-"));
  return role?.name && node ? role.name + " · " + node : given;
}

function delegate(journal: Journal, pending: Pending, ports: ConductPorts): Instruction {
  const fields = fieldsOf(pending);
  const file = ports.writeTask(journal.ticket, pending.name, taskText(pending));
  const target = targetOf(fields.model as AgentModel | undefined);
  return {
    do: "delegate",
    step: pending.name,
    title: agentTitle(journal, pending.name, String(fields.title ?? pending.name)),
    task:
      "Read the file " +
      file +
      " completely and follow it. It is your whole task. End with the JSON object it asks for.",
    ...(target ? { target } : {}),
    ...(typeof fields.runtimeMode === "string" ? { runtimeMode: fields.runtimeMode } : {}),
    ...(fields.workspace === undefined ? {} : { isolation: "worktree" as const }),
  };
}

function question(pending: Pending): Instruction {
  const data = (pending.options.data ?? {}) as Readonly<{ body?: unknown }>;
  return {
    do: "ask",
    step: pending.name,
    title: String(pending.options.title ?? pending.name),
    body: typeof data.body === "string" ? data.body : "",
    choices: (pending.options.choices ?? []) as readonly Choice[],
  };
}

function finish(journal: Journal, ports: ConductPorts): Reply {
  let settled: Settled;
  try {
    settled = settle(journal, ports.host);
  } catch (error) {
    ports.save(journal);
    return refuse("failed", error instanceof Error ? error.message : String(error));
  }
  const { outcome, labels } = settled;
  const head: Head = { ok: true, ticket: journal.ticket, title: labels.title };
  if (outcome.state !== "waiting") {
    ports.save(journal);
    return { ...head, ...outcome };
  }
  for (const item of outcome.pending) journal.issued[item.name] ??= ports.host.now();
  const next = outcome.pending.map((item) =>
    item.kind === "agent" ? delegate(journal, item, ports) : question(item),
  );
  ports.save(journal);
  return { ...head, state: "waiting", next };
}

type Refused = Readonly<{ refusal: Reply }>;

function waitingFor(
  journal: Journal,
  ports: ConductPorts,
  kind: Pending["kind"],
  step: string,
): Readonly<{ found: Pending }> | Refused {
  const { outcome } = settle(journal, ports.host);
  const pending = outcome.state === "waiting" ? outcome.pending : [];
  const found = pending.find((item) => item.kind === kind && item.name === step);
  if (found) return { found };
  const names = pending.map((item) => item.name).join(", ") || "nothing";
  return {
    refusal: refuse("not-pending", "The run does not wait for " + step + ". It waits for " + names),
  };
}

function opened(ports: ConductPorts, ticket: string): Readonly<{ journal: Journal }> | Refused {
  if (!ticketName.test(ticket)) return { refusal: refuse("bad-ticket", "Invalid ticket name") };
  const journal = ports.load(ticket);
  if (!journal) return { refusal: refuse("unknown-run", "No run was started for " + ticket) };
  return { journal };
}

export function start(ports: ConductPorts, ticket: string): Reply {
  if (!ticketName.test(ticket)) return refuse("bad-ticket", "Invalid ticket name");
  const journal: Journal = ports.load(ticket) ?? {
    schema: 1,
    ticket,
    startedAt: ports.host.now(),
    entries: [],
    issued: {},
  };
  return finish(journal, ports);
}

function usedThreads(journal: Journal) {
  return journal.entries.flatMap((entry) => {
    const thread = (entry.value as Readonly<{ thread?: Token }> | null)?.thread;
    return thread?.id ? [thread.id] : [];
  });
}

function wrongAgent(journal: Journal, pending: Pending, id: string, view: ThreadView) {
  if (usedThreads(journal).includes(id))
    return refuse("thread-used", "That agent thread already answered another step");
  if (view.relationship !== "subagent")
    return refuse("not-a-subagent", "Start the agent with delegate_task and submit its thread");
  const parent = intakeOf(journal).threadId;
  if (parent && parent !== "new" && view.parentThreadId !== parent)
    return refuse("not-this-threads-agent", "That agent was not started from this run's thread");
  const target = targetOf(fieldsOf(pending).model as AgentModel | undefined);
  const same =
    !target ||
    (view.providerInstanceId === target.providerInstanceId && view.model === target.model);
  if (same) return null;
  const wanted = target.providerInstanceId + " " + target.model;
  return refuse("wrong-model", "This step must run on " + wanted + ". Start it again there");
}

function resultOf(pending: Pending, view: ThreadView) {
  const value = extractJson(view.text);
  if (value === undefined) return { reason: "the agent did not end with the required JSON" };
  const problem = shapeMismatch(pending.options.returns as Shape, value);
  return problem === null ? { value } : { reason: "the agent's result is not valid: " + problem };
}

function judged(
  journal: Journal,
  pending: Pending,
  id: string,
  view: ThreadView | undefined,
): Readonly<{ value: unknown }> | Refused {
  if (!view) return { refusal: refuse("unknown-thread", "T3 Code has no thread " + id) };
  const wrong = wrongAgent(journal, pending, id, view);
  if (wrong) return { refusal: wrong };
  const fields = fieldsOf(pending);
  const thread: Token = {
    id,
    ...(typeof fields.title === "string" ? { title: fields.title } : {}),
    ...(typeof fields.runtimeMode === "string" ? { runtimeMode: fields.runtimeMode } : {}),
    ...(fields.model ? { model: fields.model as AgentModel } : {}),
    ...(fields.workspace === undefined ? {} : { workspace: fields.workspace }),
  };
  if (failedStates.has(view.status))
    return { value: { outcome: "failed", reason: "the agent's turn ended as " + view.status } };
  if (view.status !== "completed")
    return { refusal: refuse("not-finished", "The agent is still " + view.status + ". Wait") };
  const result = resultOf(pending, view);
  if ("reason" in result) return { value: { outcome: "failed", reason: result.reason, thread } };
  return { value: { outcome: "done", value: result.value, thread } };
}

export type Source = Readonly<{ thread: string }> | Readonly<{ failed: string }>;

export function submit(ports: ConductPorts, ticket: string, step: string, source: Source): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const waiting = waitingFor(run.journal, ports, "agent", step);
  if ("refusal" in waiting) return waiting.refusal;
  const verdict: Readonly<{ value: unknown }> | Refused =
    "failed" in source
      ? { value: { outcome: "failed", reason: source.failed.slice(0, 2000) } }
      : judged(run.journal, waiting.found, source.thread, ports.thread(source.thread));
  if ("refusal" in verdict) return verdict.refusal;
  run.journal.entries.push({ name: step, value: verdict.value, at: ports.host.now() });
  return finish(run.journal, ports);
}

export type Given = Readonly<{ choice: string; reason?: string }>;

export function answer(ports: ConductPorts, ticket: string, step: string, given: Given): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const waiting = waitingFor(run.journal, ports, "ask", step);
  if ("refusal" in waiting) return waiting.refusal;
  const choices = (waiting.found.options.choices ?? []) as readonly Choice[];
  const chosen = choices.find((item) => item.value === given.choice);
  const offered = choices.map((item) => item.value).join(", ");
  if (!chosen) return refuse("bad-choice", "Choose one of: " + offered);
  const reason = given.reason?.trim() ?? "";
  if (chosen.requireReason && !reason)
    return refuse("reason-needed", "The choice " + chosen.value + " needs the user's reason");
  const value = {
    choice: chosen.value,
    ...(reason ? { reason } : {}),
    answeredBySession: "thread",
  };
  run.journal.entries.push({ name: step, value: { value }, at: ports.host.now() });
  return finish(run.journal, ports);
}
