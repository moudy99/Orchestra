type Model = Readonly<{ instanceId: string; model: string }>;
type RunRow = Readonly<{
  id: string;
  orchestration: string;
  status: string;
  title: string;
  thread: string | null;
  startedAt: string;
  endedAt: string | null;
}>;

export type RunState = "running" | "waiting" | "completed" | "stopped" | "paused";
export type RunStep = Readonly<{
  step: string;
  kind: "agent" | "ask";
  title: string;
  state: string;
  startedAt: number;
  endedAt?: number;
  role?: string;
  node?: string;
  model?: Model;
  thread?: string;
  note?: string;
  text?: string;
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
export type RunView = Omit<RunEntry, "working"> &
  Readonly<{
    steps: readonly RunStep[];
    reason?: string;
    head?: string;
    branch?: string;
    report?: string;
  }>;

type Fields = Readonly<Record<string, unknown>>;

const states: readonly string[] = ["running", "waiting", "completed", "stopped", "paused"];
export const runPrefix = "run:";

function fields(value: unknown): Fields | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Fields)
    : null;
}

function known(value: unknown): value is Fields {
  const run = fields(value);
  return (
    run !== null &&
    typeof run["ticket"] === "string" &&
    typeof run["title"] === "string" &&
    typeof run["startedAt"] === "number" &&
    typeof run["updatedAt"] === "number" &&
    states.includes(String(run["state"]))
  );
}

function step(value: unknown) {
  const found = fields(value);
  return found !== null &&
    typeof found["step"] === "string" &&
    typeof found["title"] === "string" &&
    typeof found["startedAt"] === "number"
    ? [found as unknown as RunStep]
    : [];
}

export function parseRunIndex(value: unknown): readonly RunEntry[] | null {
  const index = fields(value);
  if (index === null || index["schema"] !== 1 || !Array.isArray(index["runs"])) return null;
  return index["runs"]
    .filter(known)
    .filter((run) => Array.isArray(run["working"])) as unknown as RunEntry[];
}

export function parseRunCatalog(value: unknown) {
  const runs = parseRunIndex(value);
  if (runs === null) return null;
  const knownTickets = new Set(runs.map((run) => run.ticket));
  const retired = fields(value)?.["retired"];
  if (Array.isArray(retired)) {
    for (const ticket of retired) if (typeof ticket === "string") knownTickets.add(ticket);
  }
  return { runs, knownTickets };
}

export function parseRunView(value: unknown): RunView | null {
  if (!known(value) || value["schema"] !== 1 || !Array.isArray(value["steps"])) return null;
  return { ...(value as unknown as RunView), steps: value["steps"].flatMap(step) };
}

export type StepDetail = Readonly<{ task?: string; result?: unknown }>;

export function stepDetailsPath(ticket: string) {
  return "/orchestra/runs/" + encodeURIComponent(ticket) + ".steps.json";
}

export function parseStepDetail(value: unknown, step: string): StepDetail | null {
  const found = fields(fields(value)?.[step]);
  if (found === null) return null;
  const task = typeof found["task"] === "string" ? { task: found["task"] } : {};
  return { ...task, ...(found["result"] === undefined ? {} : { result: found["result"] }) };
}

function fieldName(key: string) {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function shownValue(value: unknown, indent: string): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value.length === 0
      ? "None"
      : value.map((item) => indent + "• " + shownValue(item, indent + "  ").trimStart()).join("\n");
  const found = fields(value);
  if (found === null) return String(value);
  return Object.entries(found)
    .map(([key, item]) => indent + fieldName(key) + ": " + shownValue(item, indent + "  "))
    .join("\n");
}

export function resultFields(result: unknown) {
  const found = fields(result);
  if (found === null) return [{ label: "Result", text: shownValue(result, "") }];
  return Object.entries(found).map(([key, item]) => ({
    label: fieldName(key),
    text: shownValue(item, ""),
  }));
}

export function threadRun(
  runs: readonly RunEntry[],
  threadId: string | null,
  ticket: string | undefined,
): RunEntry | null {
  const mine = (run: RunEntry) =>
    (ticket !== undefined &&
      run.ticket === ticket &&
      (threadId === null || !run.thread || run.thread === threadId)) ||
    (threadId !== null && run.thread === threadId);
  return runs.filter(mine).toSorted((left, right) => right.startedAt - left.startedAt)[0] ?? null;
}

export type Activity = "working" | "waiting" | "paused" | null;

export function activityOf(run: RunEntry | null): Activity {
  if (run?.state === "running") return "working";
  if (run?.state === "paused") return "paused";
  return run?.state === "waiting" ? "waiting" : null;
}

export function orphanedTicket(run: RunEntry | null, threadBusy: boolean | null) {
  return run?.state === "running" && threadBusy === false ? run.ticket : null;
}

const workingPhases: readonly string[] = ["running", "connecting"];

export function resumeTicket(run: RunEntry | null, threadId: string | null, phase: string) {
  if (!threadId || !run || workingPhases.includes(phase) || activityOf(run) === null)
    return undefined;
  return !run.thread || run.thread === threadId ? run.ticket : undefined;
}

// A send can race the first index load or the next publication. Only a known
// terminal ticket is evidence that the locally started run has finished.
export function followUp(
  run: RunEntry | null,
  threadId: string | null,
  phase: string,
  saved: string | undefined,
  loading: boolean,
) {
  if (!threadId || workingPhases.includes(phase)) return undefined;
  if (loading && saved) return null;
  const active = resumeTicket(run, threadId, phase);
  if (active) return active;
  return saved && runStarting(run, saved) ? saved : undefined;
}

export function threadLive(run: RunEntry | null, phase: string | undefined) {
  return activityOf(run) !== null || (phase !== undefined && workingPhases.includes(phase));
}

export function workingRoles(run: RunEntry | null) {
  if (run?.state !== "running") return [];
  return run.working.flatMap((agent) => (agent.role === undefined ? [] : [agent.role]));
}

export function agentName(title: string) {
  return title.split(" · ")[0] ?? title;
}

export function runWords(run: RunEntry | null) {
  if (run === null) return "No run in this thread yet";
  if (run.state === "paused") return "Run paused";
  if (run.state === "waiting") return "The run waits for your answer";
  if (run.state !== "running") return "Run " + run.state;
  const names = run.working.map((agent) => agentName(agent.title));
  return names.length === 0
    ? "Run running"
    : names.join(", ") + (names.length === 1 ? " is working" : " are working");
}

export function elapsed(from: number, to: number) {
  const seconds = Math.max(0, Math.round((to - from) / 1000));
  const minutes = Math.floor(seconds / 60);
  if (minutes === 0) return seconds + "s";
  if (minutes < 60) return minutes + "m " + (seconds % 60) + "s";
  return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
}

export function runRows(runs: readonly RunEntry[], titles: ReadonlyMap<string, string>): RunRow[] {
  return runs.map((run) => ({
    id: runPrefix + run.ticket,
    orchestration: run.orchestration ?? "",
    status: run.state,
    title: (run.thread === undefined ? undefined : titles.get(run.thread)) || run.title,
    thread: run.thread ?? null,
    startedAt: new Date(run.startedAt).toISOString(),
    endedAt: activityOf(run) !== null ? null : new Date(run.updatedAt).toISOString(),
  }));
}

export function usedModels(steps: readonly RunStep[]): Readonly<Record<string, Model>> {
  const models: Record<string, Model> = {};
  for (const item of steps)
    if (item.role !== undefined && item.model !== undefined) models[item.role] = item.model;
  return models;
}

export type RouteMark = "done" | "running" | "waiting" | "paused" | "failed" | "passed" | "ahead";

function named(step: string, node: string) {
  const prefix = "n-" + node + "-";
  return step.startsWith(prefix) && /^\d+(-|$)/.test(step.slice(prefix.length));
}

function stepNode(step: RunStep, nodes: readonly string[]) {
  if (step.node !== undefined) return step.node;
  return nodes
    .filter((node) => named(step.step, node))
    .toSorted((left, right) => right.length - left.length)[0];
}

function markOf(steps: readonly RunStep[]): RouteMark {
  const states = steps.map((step) => step.state);
  if (states.includes("running")) return "running";
  if (states.includes("waiting")) return "waiting";
  if (states.includes("paused")) return "paused";
  const latest = new Map<string, string>();
  for (const step of steps) if (step.kind === "agent") latest.set(step.role ?? "", step.state);
  const failed = [...latest.values()].some((state) => state === "failed" || state === "stopped");
  return failed ? "failed" : "done";
}

export function routeMarks(nodes: readonly string[], view: RunView): RouteMark[] {
  const seen = new Map<string, RunStep[]>();
  let reached = -1;
  for (const step of view.steps) {
    const node = stepNode(step, nodes);
    const index = node === undefined ? -1 : nodes.indexOf(node);
    if (node === undefined || index < 0) continue;
    seen.set(node, [...(seen.get(node) ?? []), step]);
    reached = index;
  }
  const finished = view.state === "completed";
  return nodes.map((node, index) => {
    if (!finished && index > reached) return "ahead";
    const steps = seen.get(node);
    return steps === undefined ? "passed" : markOf(steps);
  });
}

function stepTask(title: string) {
  return title.split(" · ").slice(1).join(" · ") || title;
}

export function runDetail(view: RunView | null) {
  if (view === null) return "";
  if (view.state === "stopped") return view.reason ?? "The run stopped.";
  if (view.state === "completed") {
    const agents = view.steps.filter((step) => step.kind === "agent").length;
    return agents + (agents === 1 ? " agent step" : " agent steps");
  }
  const now = view.steps.filter((step) => step.state === view.state);
  const words = now.map((step) => (step.kind === "ask" ? step.title : stepTask(step.title)));
  return [...new Set(words)].join(", ");
}

function liveSteps(view: RunView | null, role: string) {
  if (view?.state !== "running" && view?.state !== "waiting") return [];
  return view.steps.filter((step) => step.role === role);
}

export function agentSince(view: RunView | null, role: string) {
  const now = liveSteps(view, role).filter((step) => step.state === "running");
  return now.length === 0 ? null : Math.min(...now.map((step) => step.startedAt));
}

export function agentRanModel(view: RunView | null, role: string) {
  return liveSteps(view, role).findLast((step) => step.model !== undefined)?.model;
}

export function runStarting(run: RunEntry | null, ticket: string | undefined) {
  return ticket !== undefined && run?.ticket !== ticket;
}
