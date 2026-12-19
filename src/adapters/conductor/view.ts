import type { AgentModel } from "../t3/runtime.ts";
import { stoppedWithThread, type Journal, type Settled } from "./journal.ts";
import { intakeThread } from "./judge.ts";

export type StepState =
  "running" | "done" | "failed" | "waiting" | "answered" | "stopped" | "paused";
export type StepView = Readonly<{
  step: string;
  kind: "agent" | "ask";
  title: string;
  state: StepState;
  startedAt: number;
  endedAt?: number;
  role?: string;
  node?: string;
  model?: Readonly<{ instanceId: string; model: string }>;
  thread?: string;
  note?: string;
  text?: string;
}>;
export type RunState = "running" | "waiting" | "completed" | "stopped" | "paused";
export type RunView = Readonly<{
  schema: 1;
  checkpoint?: number;
  ticket: string;
  title: string;
  state: RunState;
  startedAt: number;
  updatedAt: number;
  steps: readonly StepView[];
  orchestration?: string;
  thread?: string;
  reason?: string;
  head?: string;
  branch?: string;
  report?: string;
}>;
export type RunEntry = Readonly<{
  checkpoint?: number;
  ticket: string;
  title: string;
  state: RunState;
  startedAt: number;
  updatedAt: number;
  working: readonly Readonly<{ title: string; role?: string }>[];
  orchestration?: string;
  thread?: string;
}>;
export type RunIndex = Readonly<{
  schema: 1;
  runs: readonly RunEntry[];
  retired?: readonly string[];
}>;

const textLimit = 6000;
const reportLimit = 60_000;
const texts = ["summary", "report", "plan", "requirements"];
const lists: readonly (readonly [string, string, string])[] = [
  ["openQuestions", "open question", "open questions"],
  ["findings", "finding", "findings"],
  ["bugs", "bug", "bugs"],
];

type Fields = Readonly<Record<string, unknown>>;

function fields(value: unknown): Fields {
  return typeof value === "object" && value !== null ? (value as Fields) : {};
}

function word(value: unknown, limit: number) {
  return typeof value === "string" && value ? value.slice(0, limit) : undefined;
}

function counted(value: Fields) {
  const parts = lists.flatMap(([key, one, many]) => {
    const found = value[key];
    if (!Array.isArray(found) || found.length === 0) return [];
    return [found.length + " " + (found.length === 1 ? one : many)];
  });
  return parts.join(", ") || undefined;
}

function agentResult(entry: Fields, ended: boolean) {
  if (entry.outcome === undefined) return { state: ended ? "stopped" : "running" } as const;
  const thread = word(fields(entry.thread).id, 400);
  if (entry.outcome !== "done")
    return { state: "failed", thread, note: word(entry.reason, textLimit) } as const;
  const value = fields(entry.value);
  const text = texts.map((key) => word(value[key], textLimit)).find(Boolean);
  return { state: "done", thread, note: counted(value), text } as const;
}

function askResult(entry: Fields, ended: boolean) {
  const given = fields(entry.value);
  if (given.choice === undefined) return { state: ended ? "stopped" : "waiting" } as const;
  return {
    state: "answered",
    note: word(given.choice, 200),
    text: word(given.reason, textLimit),
  } as const;
}

function defined<A extends object>(value: A): A {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as A;
}

function model(value: AgentModel | undefined) {
  return value ? { instanceId: value.instanceId, model: value.model } : undefined;
}

function steps(journal: Journal, state: RunState): StepView[] {
  const ended = state === "stopped" || state === "completed";
  const entries = new Map(journal.entries.map((item) => [item.name, item]));
  return Object.entries(journal.issued).map(([step, issued]) => {
    const entry = entries.get(step);
    const kind = issued.task === undefined ? "ask" : "agent";
    const result = (kind === "agent" ? agentResult : askResult)(fields(entry?.value), ended);
    const used = fields(fields(entry?.value).thread);
    return defined({
      step,
      kind,
      title: issued.title ?? word(used.title, 400) ?? step,
      startedAt: issued.at,
      endedAt: entry?.at,
      role: issued.role,
      node: issued.node,
      model: model(issued.model ?? (used.model as AgentModel | undefined)),
      ...(!entry && state === "paused" ? { state: "paused" as const } : result),
    });
  });
}

function stateOf(outcome: Settled["outcome"]): RunState {
  if (outcome.state !== "waiting") return outcome.state;
  return outcome.pending.some((item) => item.kind === "ask") ? "waiting" : "running";
}

export function viewOf(journal: Journal, settled: Settled, now: number): RunView {
  const { outcome, labels } = settled;
  const state = journal.stopped?.reason === stoppedWithThread ? "paused" : stateOf(outcome);
  const result = fields(outcome.state === "completed" ? outcome.result : undefined);
  return defined({
    schema: 1 as const,
    ticket: journal.ticket,
    title: labels.title || journal.ticket,
    state,
    checkpoint: journal.checkpoint,
    startedAt: journal.startedAt,
    updatedAt:
      outcome.state === "waiting"
        ? now
        : (journal.stopped?.at ?? journal.entries.at(-1)?.at ?? now),
    steps: steps(journal, state),
    orchestration: labels.tags.find((tag) => tag.startsWith("orch:"))?.slice(5),
    thread: journal.parent ?? intakeThread(journal),
    reason:
      state === "stopped" && outcome.state === "stopped"
        ? outcome.reason.slice(0, textLimit)
        : undefined,
    head: word(result.head, 80),
    branch: word(result.branch, 400),
    report: word(result.report, reportLimit),
  });
}

function entryOf(view: RunView): RunEntry {
  return defined({
    ticket: view.ticket,
    checkpoint: view.checkpoint,
    title: view.title,
    state: view.state,
    startedAt: view.startedAt,
    updatedAt: view.updatedAt,
    working: view.steps
      .filter((step) => step.state === "running")
      .map((step) => defined({ title: step.title, role: step.role })),
    orchestration: view.orchestration,
    thread: view.thread,
  });
}

export function isRunView(value: unknown): value is RunView {
  const view = fields(value);
  return (
    view.schema === 1 &&
    typeof view.ticket === "string" &&
    typeof view.startedAt === "number" &&
    Array.isArray(view.steps) &&
    view.steps.every((step) => step !== null && typeof step === "object")
  );
}

export function indexOf(views: readonly RunView[], keep: number): RunIndex {
  const runs: RunEntry[] = [];
  const retired: string[] = [];
  const newest = views.toSorted((left, right) => right.startedAt - left.startedAt);
  for (const [index, view] of newest.entries()) {
    if (index >= keep && (view.state === "completed" || view.state === "stopped"))
      retired.push(view.ticket);
    else runs.push(entryOf(view));
  }
  return { schema: 1, runs, ...(retired.length ? { retired } : {}) };
}
