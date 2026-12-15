export type Call = Readonly<{
  orchestration: string;
  revision: number;
  thread: string;
  ticket: string;
  request: string;
  requestSha256: string;
}>;

export type Parsed = { ok: true; call: Call } | { ok: false; reason: string };

const ticketRule = /^orchestra-\d{8}-\d{4}-[a-z0-9]{4}$/;
const callLine =
  /^orchestra-call v1 · ticket (\S+) · orchestration (\S+)@(\d+) · thread (\S+) · request sha256:([0-9a-f]{64})$/;

export function newTicket(now: Date, random: () => number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp =
    now.getUTCFullYear() +
    pad(now.getUTCMonth() + 1) +
    pad(now.getUTCDate()) +
    "-" +
    pad(now.getUTCHours()) +
    pad(now.getUTCMinutes());
  const tail = Array.from({ length: 4 }, () => "0123456789abcdef"[Math.floor(random() * 16)]).join(
    "",
  );
  return "orchestra-" + stamp + "-" + tail;
}

export function marker(ticket: string) {
  return "--- orchestra-call " + ticket + " ---";
}

export function buildCall(input: {
  orchestration: string;
  revision: number;
  name: string;
  thread: string;
  request: string;
  ticket: string;
  entry: string;
  models?: Readonly<Record<string, Model>>;
  runtimeMode?: string | undefined;
}) {
  const hash = sha256(input.request);
  const models = modelsLine(input.models);
  const mode = runtimeModes.includes(input.runtimeMode ?? "")
    ? ["orchestra-mode v1 · " + input.runtimeMode]
    : [];
  return [
    "🎼 Orchestra · " + input.name,
    input.request,
    marker(input.ticket),
    "orchestra-call v1 · ticket " +
      input.ticket +
      " · orchestration " +
      input.orchestration +
      "@" +
      input.revision +
      " · thread " +
      input.thread +
      " · request sha256:" +
      hash,
    ...(models === null ? [] : [models]),
    ...mode,
    "Before anything else, read and follow " + input.entry,
  ].join("\n");
}

const runtimeModes = ["full-access", "auto", "auto-accept-edits", "approval-required"];

export function modelsLine(models: Readonly<Record<string, Model>> | undefined) {
  const entries = Object.entries(models ?? {});
  if (entries.length === 0) return null;
  const keyed = Object.fromEntries(
    entries.map(([role, model]) => [
      "role:" + role,
      { instanceId: model.instanceId, model: model.model },
    ]),
  );
  return "orchestra-models v1 · " + JSON.stringify(keyed);
}

export function parseCall(text: string): Parsed {
  const lines = text.split("\n");
  const head = lines[0] ?? "";
  if (!head.startsWith("🎼 Orchestra · ")) return { ok: false, reason: "not a call" };
  const markers = lines.filter((line) => line.startsWith("--- orchestra-call "));
  const [found] = markers;
  if (markers.length !== 1 || found === undefined)
    return { ok: false, reason: "expected one call marker" };
  const index = lines.indexOf(found);
  const ticket = found.slice("--- orchestra-call ".length, -" ---".length);
  if (!ticketRule.test(ticket)) return { ok: false, reason: "bad ticket" };
  const callLines = lines.filter((line) => line.startsWith("orchestra-call v1 · "));
  if (callLines.length !== 1) return { ok: false, reason: "expected one call line" };
  const [, lineTicket, orchestration, revision, thread, hash] =
    callLine.exec(lines[index + 1] ?? "") ?? [];
  if (!lineTicket || !orchestration || !revision || !thread || !hash)
    return { ok: false, reason: "bad call line" };
  if (lineTicket !== ticket) return { ok: false, reason: "ticket does not match its marker" };
  const request = lines.slice(1, index).join("\n");
  if (sha256(request) !== hash) return { ok: false, reason: "request hash does not match" };
  return {
    ok: true,
    call: {
      orchestration,
      revision: Number(revision),
      thread,
      ticket,
      request,
      requestSha256: hash,
    },
  };
}

const k = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function utf8(text: string) {
  return new TextEncoder().encode(text);
}

export function sha256(text: string) {
  const bytes = utf8(text);
  const length = bytes.length;
  const blocks = Math.ceil((length + 9) / 64);
  const buffer = new Uint8Array(blocks * 64);
  buffer.set(bytes);
  buffer[length] = 0x80;
  const view = new DataView(buffer.buffer);
  view.setUint32(buffer.length - 8, Math.floor(length / 0x20000000));
  view.setUint32(buffer.length - 4, (length * 8) >>> 0);
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const w = new Uint32Array(64);
  const at = (array: ArrayLike<number>, index: number) => array[index] ?? 0;
  for (let block = 0; block < blocks; block++) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(block * 64 + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = at(w, i - 15);
      const b = at(w, i - 2);
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (at(w, i - 16) + s0 + at(w, i - 7) + s1) >>> 0;
    }
    let a = at(h, 0);
    let b = at(h, 1);
    let c = at(h, 2);
    let d = at(h, 3);
    let e = at(h, 4);
    let f = at(h, 5);
    let g = at(h, 6);
    let hh = at(h, 7);
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + s1 + ch + at(k, i) + at(w, i)) >>> 0;
      const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    const v = [a, b, c, d, e, f, g, hh];
    for (let n = 0; n < 8; n++) h[n] = (at(h, n) + at(v, n)) >>> 0;
  }
  return h.map((value) => value.toString(16).padStart(8, "0")).join("");
}

export type Model = Readonly<{ instanceId: string; model: string }>;
export type SnapshotAgent = Readonly<{
  role: string;
  name: string;
  permission: string;
  model: Model | null;
  skills: readonly string[];
  nickname?: string;
  defined?: Model | null;
}>;
export type SnapshotOrchestration = Readonly<{
  id: string;
  name: string;
  revision: number;
  archived: boolean;
  damaged: boolean;
  starter: boolean;
  approval: "always" | "follow-thread";
  updatedAt?: string;
  agents: readonly SnapshotAgent[];
  route: readonly SnapshotNode[];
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
  edges: readonly SnapshotEdge[];
}>;
export type Snapshot = Readonly<{ schema: 1; orchestrations: readonly SnapshotOrchestration[] }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function model(value: unknown): Model | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (typeof value.instanceId !== "string" || typeof value.model !== "string") return undefined;
  return { instanceId: value.instanceId, model: value.model };
}

function agent(value: unknown): SnapshotAgent | undefined {
  if (!isRecord(value)) return undefined;
  const binding = model(value.model);
  if (binding === undefined) return undefined;
  if (typeof value.role !== "string" || typeof value.name !== "string") return undefined;
  if (typeof value.permission !== "string") return undefined;
  const skills = Array.isArray(value.skills)
    ? value.skills.filter((skill): skill is string => typeof skill === "string")
    : [];
  return {
    role: value.role,
    name: value.name,
    permission: value.permission,
    model: binding,
    skills,
  };
}

function edge(value: unknown): SnapshotEdge | undefined {
  if (!isRecord(value) || typeof value.outcome !== "string" || typeof value.to !== "string")
    return undefined;
  return {
    outcome: value.outcome,
    to: value.to,
    ...(typeof value.repeat === "string" ? { repeat: value.repeat } : {}),
    ...(typeof value.limit === "number" ? { limit: value.limit } : {}),
  };
}

function routeNode(value: unknown): SnapshotNode | undefined {
  if (!isRecord(value) || typeof value.node !== "string") return undefined;
  if (typeof value.label !== "string" || !Array.isArray(value.agents)) return undefined;
  const agents = value.agents.filter((role): role is string => typeof role === "string");
  if (agents.length !== value.agents.length) return undefined;
  const edges = Array.isArray(value.edges) ? value.edges.map(edge) : [];
  if (edges.some((item) => item === undefined)) return undefined;
  const kind = typeof value.kind === "string" ? value.kind : "";
  return { node: value.node, label: value.label, kind, agents, edges: edges as SnapshotEdge[] };
}

function routeOf(value: unknown): SnapshotNode[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return undefined;
  const nodes = value.map(routeNode);
  return nodes.every((node) => node !== undefined) ? (nodes as SnapshotNode[]) : undefined;
}

function orchestration(value: unknown): SnapshotOrchestration | undefined {
  if (!isRecord(value)) return undefined;
  if (typeof value.id !== "string" || typeof value.name !== "string") return undefined;
  if (typeof value.revision !== "number" || !Number.isInteger(value.revision)) return undefined;
  if (value.approval !== "always" && value.approval !== "follow-thread") return undefined;
  if (!Array.isArray(value.agents)) return undefined;
  const agents: SnapshotAgent[] = [];
  for (const item of value.agents) {
    const parsed = agent(item);
    if (!parsed) return undefined;
    agents.push(parsed);
  }
  const route = routeOf(value.route);
  if (!route) return undefined;
  return {
    id: value.id,
    name: value.name,
    revision: value.revision,
    archived: value.archived === true,
    damaged: value.damaged === true,
    starter: value.starter === true,
    approval: value.approval,
    ...(typeof value.updatedAt === "string" ? { updatedAt: value.updatedAt } : {}),
    agents,
    route,
  };
}

export function snapshotSchema(value: unknown): Snapshot | null {
  if (!isRecord(value) || value.schema !== 1) return null;
  if (!Array.isArray(value.orchestrations)) return null;
  const orchestrations: SnapshotOrchestration[] = [];
  for (const item of value.orchestrations) {
    const parsed = orchestration(item);
    if (!parsed) return null;
    orchestrations.push(parsed);
  }
  return { schema: 1, orchestrations };
}

export function findOrchestration(snapshot: Snapshot | null, id: string | null | undefined) {
  if (!snapshot || !id) return null;
  return snapshot.orchestrations.find((item) => item.id === id) ?? null;
}

export type ThreadEntry = Readonly<{
  orchestration: string;
  revision: number;
  ticket?: string;
  requestSha256?: string;
  project?: string;
  startedAt?: string;
  approved?: string;
  models?: Readonly<Record<string, Model>>;
}>;

export function shouldStart(input: {
  enabled: boolean;
  routeKind: string;
  latestUserMessageAt: string | null;
  prompt: string;
}) {
  if (!input.enabled) return false;
  const first = input.routeKind === "draft" || input.latestUserMessageAt === null;
  if (!first) return false;
  const prompt = input.prompt.trim();
  if (prompt.length === 0) return false;
  if (prompt.startsWith("/")) return false;
  return parseCall(prompt).ok === false;
}

export type Run = Readonly<{
  id: string;
  workflow: string;
  startedAt: string;
  tags: readonly string[];
}>;

export function pickRun(runs: readonly Run[], ticket?: string) {
  if (ticket) return runs.find((run) => run.tags.includes("ticket:" + ticket)) ?? null;
  const orchestra = runs.filter((run) => run.workflow === "orchestra");
  if (orchestra.length === 0) return null;
  return orchestra.reduce((best, run) => (run.startedAt > best.startedAt ? run : best));
}

export type Step = Readonly<{
  id: string;
  label: string;
  state: "pending" | "running" | "waiting" | "done" | "failed";
  outcome?: string;
  model?: Model | null;
  thread?: string;
}>;

export type Question = Readonly<{
  id: string;
  title: string;
  policy?: string;
  answered?: boolean;
  blocked?: boolean;
}>;

export type RunDetail = Readonly<{
  run: Readonly<{
    id: string;
    workflow: string;
    state: string;
    reason?: string;
    tags: readonly string[];
  }>;
  steps: readonly Step[];
  questions: readonly Question[];
  intake?: Readonly<{ project?: string; requestSha256?: string }>;
  models?: Readonly<Record<string, Model | null>>;
}>;

const doneStep = /^n-(.+)-(\d+)-done$/;
const nodeStep = /^n-(.+)-(\d+)(?:-try\d+)?$/;

function nodeOf(step: Step) {
  return nodeStep.exec(step.id)?.[1] ?? step.label;
}

export type Notice = Readonly<{
  key: string;
  label: string;
  detail: string;
  model?: Model | null;
  tone: "info" | "working" | "waiting" | "done" | "stopped";
  thread?: string;
  approval?: boolean;
}>;

export type AgentWait = Readonly<{ thread: string; step: string; approval: boolean }>;

export type ShellLike = Readonly<{
  id: string;
  environmentId: string;
  workflowRun?: Readonly<{ runId: string; step: string }> | null | undefined;
  hasPendingApprovals: boolean;
  hasPendingUserInput: boolean;
}>;

export type Activity = "working" | "waiting" | null;

export function runActivity(detail: RunDetail | null, waits: readonly AgentWait[]): Activity {
  if (detail === null) return null;
  if (detail.run.state === "paused") return "waiting";
  const live = detail.run.state === "running" || detail.run.state === "waiting";
  if (!live) return null;
  if (waits.length > 0 || detail.questions.length > 0) return "waiting";
  return "working";
}

export function agentWaits(
  shells: readonly ShellLike[],
  environmentId: string,
  runId: string | null,
): AgentWait[] {
  return shells.flatMap((shell) => {
    const origin = shell.workflowRun;
    if (!origin || runId === null || origin.runId !== runId) return [];
    if (shell.environmentId !== environmentId) return [];
    if (!shell.hasPendingApprovals && !shell.hasPendingUserInput) return [];
    return [{ thread: shell.id, step: origin.step, approval: shell.hasPendingApprovals }];
  });
}

type Roster = Readonly<{
  labels: Map<string, string>;
  names: Map<string, string>;
  models: Map<string, Model | null>;
}>;

function rosterOf(
  orchestration: SnapshotOrchestration | null,
  chosen: Readonly<Record<string, Model | null>> | undefined,
): Roster {
  const labels = new Map<string, string>();
  const names = new Map<string, string>();
  const models = new Map<string, Model | null>();
  for (const stop of orchestration?.route ?? []) {
    labels.set(stop.node, stop.label);
    const agents = stop.agents.flatMap((role) => {
      const found = orchestration?.agents.find((item) => item.role === role);
      return found ? [found] : [];
    });
    if (agents.length > 0) names.set(stop.node, agents.map(agentLabel).join(", "));
    const [only] = agents;
    if (agents.length === 1 && only)
      models.set(stop.node, ownValue(chosen, only.role) ?? (chosen ? null : only.model));
  }
  return { labels, names, models };
}

export function rolesAt(orchestration: SnapshotOrchestration | null, node: string | null) {
  if (node === null) return [];
  return orchestration?.route.find((stop) => stop.node === node)?.agents ?? [];
}

function stepNotice(step: Step, roster: Roster): Notice | null {
  const done = doneStep.exec(step.id)?.[1];
  if (done !== undefined)
    return {
      key: step.id,
      label: (roster.names.get(done) ?? roster.labels.get(done) ?? done) + " completed",
      detail: step.outcome ?? "done",
      model: step.model ?? roster.models.get(done) ?? null,
      tone: "done",
    };
  if (!nodeStep.test(step.id)) return null;
  const node = nodeOf(step);
  const who = roster.names.get(node) ?? roster.labels.get(node) ?? node;
  return {
    key: step.id,
    label: "Now " + who + " started",
    detail: "",
    model: step.model ?? roster.models.get(node) ?? null,
    tone: step.state === "running" ? "working" : "info",
  };
}

function finalNotice(run: RunDetail["run"]): Notice | null {
  if (run.state === "completed")
    return { key: "final", label: "Orchestra finished · completed", detail: "", tone: "done" };
  if (run.state !== "stopped" && run.state !== "cancelled") return null;
  return {
    key: "final",
    label: "Orchestra stopped · " + (run.reason ?? run.state),
    detail: "",
    tone: "stopped",
  };
}

function stepNode(step: string, roster: Roster) {
  const nodes = [...roster.labels.keys()].filter(
    (node) => step.startsWith("n-" + node + "-") && /^\d/.test(step.slice(node.length + 3)),
  );
  return nodes.sort((left, right) => right.length - left.length)[0] ?? null;
}

function waiterName(step: string, orchestration: SnapshotOrchestration | null, roster: Roster) {
  const node = stepNode(step, roster);
  if (node === null) return "An Orchestra agent";
  const roles = rolesAt(orchestration, node);
  const rest = step
    .slice(node.length + 3)
    .replace(/^\d+(?:-try\d+)?-?/, "")
    .replace(/-alt\d+$/, "");
  const own = roles.length > 1 ? roles.find((role) => role === rest) : undefined;
  const agent = orchestration?.agents.find((item) => item.role === own);
  if (agent) return agentLabel(agent);
  return roster.names.get(node) ?? roster.labels.get(node) ?? node;
}

export function agentStepName(step: string, orchestration: SnapshotOrchestration | null) {
  const roster = rosterOf(orchestration, undefined);
  const node = stepNode(step, roster);
  if (node === null) return step;
  const rest = step.slice(node.length + 3);
  const visit = Number(/^\d+/.exec(rest)?.[0] ?? "1");
  const attempt = /-try(\d+)/.exec(rest)?.[1];
  const fallback = /-alt(\d+)$/.exec(rest)?.[1];
  const roles = rolesAt(orchestration, node);
  const stops = (orchestration?.route ?? []).filter((stop) =>
    stop.agents.some((role) => roles.includes(role)),
  );
  const place = stops.length > 1 ? (roster.labels.get(node) ?? node) : null;
  return [
    waiterName(step, orchestration, roster),
    place,
    visit > 1 ? "round " + visit : null,
    attempt === undefined ? null : "try " + attempt,
    fallback === undefined ? null : "fallback " + fallback,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

export function agentSteps<T extends Readonly<{ kind: string; name: string }>>(
  steps: readonly T[],
  orchestration: SnapshotOrchestration | null,
): T[] {
  return steps
    .filter((step) => step.kind === "agent")
    .map((step) => ({ ...step, name: agentStepName(step.name, orchestration) }));
}

function waitNotice(
  wait: AgentWait,
  orchestration: SnapshotOrchestration | null,
  roster: Roster,
): Notice {
  const who = waiterName(wait.step, orchestration, roster);
  return {
    key: "agent-" + wait.thread,
    label: who + (wait.approval ? " needs your approval" : " has a question for you"),
    detail: "Open its thread to answer",
    tone: "waiting",
    thread: wait.thread,
    approval: wait.approval,
  };
}

export function noticesOf(
  detail: RunDetail,
  orchestration: SnapshotOrchestration | null,
  approvedBy?: string,
  chosen?: Readonly<Record<string, Model>>,
  waits: readonly AgentWait[] = [],
): Notice[] {
  const roster = rosterOf(orchestration, detail.models ?? chosen);
  const started = orchestration
    ? "Orchestra " + orchestration.name + " started"
    : "Orchestra started";
  const notices: Notice[] = [{ key: "started", label: started, detail: "", tone: "info" }];
  for (const step of detail.steps) {
    const notice = stepNotice(step, roster);
    if (!notice) continue;
    if (notices.at(-1)?.label === notice.label) notices[notices.length - 1] = notice;
    else notices.push(notice);
  }
  if (approvedBy !== undefined)
    notices.push({
      key: "approved",
      label: "Scope approved automatically",
      detail: "this thread runs in " + approvedBy,
      tone: "info",
    });
  for (const question of detail.questions.filter((item) => item.answered !== true))
    notices.push({
      key: "question-" + question.id,
      label: "Orchestra needs you · " + question.title,
      detail: "Answer",
      tone: "waiting",
    });
  const final = finalNotice(detail.run);
  const lastAgent = detail.steps.filter((step) => step.thread).at(-1);
  const failed = lastAgent?.state === "failed" ? lastAgent.thread : undefined;
  if (final && detail.run.state === "stopped" && failed)
    return [...notices, { ...final, detail: "Open the agent's thread", thread: failed }];
  if (final) return [...notices, final];
  return [...notices, ...waits.map((wait) => waitNotice(wait, orchestration, roster))];
}

export function currentNode(detail: RunDetail) {
  if (detail.run.state !== "running" && detail.run.state !== "waiting") return null;
  const running = detail.steps.find((step) => step.state === "running" && nodeStep.test(step.id));
  if (running) return nodeOf(running);
  const waiting = detail.questions.find((question) => question.answered !== true);
  if (waiting) return null;
  const done = detail.steps.filter((step) => doneStep.test(step.id)).at(-1);
  return done ? (doneStep.exec(done.id)?.[1] ?? null) : null;
}

export function autoApproval(
  entry: ThreadEntry | null,
  detail: RunDetail,
  threadMode: string,
): string | null {
  if (!entry || entry.approved || !entry.ticket || !entry.requestSha256) return null;
  if (threadMode !== "auto" && threadMode !== "full-access") return null;
  if (detail.run.state !== "waiting") return null;
  const open = detail.questions.filter((question) => question.answered !== true);
  const [question] = open;
  if (open.length !== 1 || question === undefined) return null;
  if (question.policy !== "follow-thread" || question.blocked === true) return null;
  const tags = detail.run.tags;
  if (!tags.includes("ticket:" + entry.ticket)) return null;
  if (!tags.includes("orch:" + entry.orchestration)) return null;
  if (!tags.includes("rev:" + entry.revision)) return null;
  if (detail.intake?.requestSha256 !== entry.requestSha256) return null;
  if (entry.project !== undefined && !samePath(detail.intake.project, entry.project)) return null;
  return question.id;
}

function samePath(left: string | undefined, right: string) {
  const plain = (path: string) => path.replaceAll("\\", "/").replace(/\/+$/, "").toLowerCase();
  return left !== undefined && plain(left) === plain(right);
}

export type SendContext = Readonly<{
  enabled: boolean;
  promptRef: { current: string };
  applyPromptReplacementStable: (start: number, end: number, text: string) => void;
  environmentId: string;
  activeThreadId: string | null;
  activeThread: { readonly latestUserMessageAt: string | null } | null | undefined;
  routeKind: string;
  runtimeMode?: string | undefined;
  draftId: string | null;
  gitCwd: string | null;
  snapshot: Snapshot | null;
  defaultId: string | null;
  threadEntry: ThreadEntry | null;
  entry: string;
  now: Date;
  random: () => number;
  store: (entry: ThreadEntry) => void;
  /** The designer rule, when the composer has the live model list to build a designer call. */
  designer?: (prompt: string) => Readonly<{ action: "send" | "cancel"; text: string }> | null;
}>;

export function orchestraBeforeSend(context: SendContext): "send" | "cancel" {
  const prompt = context.promptRef.current;
  const designer = context.designer?.(prompt);
  if (designer?.action === "cancel") return "cancel";
  if (designer) {
    context.applyPromptReplacementStable(0, prompt.length, designer.text);
    return "send";
  }
  const start = shouldStart({
    enabled: context.enabled,
    routeKind: context.routeKind,
    latestUserMessageAt: context.activeThread?.latestUserMessageAt ?? null,
    prompt,
  });
  if (!start) return "send";
  const id = context.threadEntry?.orchestration ?? context.defaultId;
  const orchestration = findOrchestration(context.snapshot, id);
  if (!orchestration || orchestration.damaged || orchestration.archived) return "cancel";
  const chosen = context.threadEntry?.orchestration === orchestration.id;
  const picked = { ...customModels(orchestration), ...(chosen ? context.threadEntry?.models : {}) };
  const models = Object.keys(picked).length > 0 ? picked : undefined;
  const ticket = newTicket(context.now, context.random);
  const thread = context.activeThreadId ?? "new";
  const text = buildCall({
    orchestration: orchestration.id,
    revision: orchestration.revision,
    name: orchestration.name,
    thread,
    request: prompt,
    ticket,
    entry: context.entry,
    runtimeMode: context.runtimeMode,
    ...(models === undefined ? {} : { models }),
  });
  context.applyPromptReplacementStable(0, prompt.length, text);
  context.store({
    orchestration: orchestration.id,
    revision: orchestration.revision,
    ticket,
    requestSha256: sha256(prompt),
    ...(context.gitCwd === null ? {} : { project: context.gitCwd }),
    startedAt: context.now.toISOString(),
    ...(models === undefined ? {} : { models }),
  });
  return "send";
}

export type RunRow = Readonly<{
  id: string;
  workflow: string;
  tags: readonly string[];
  status: string;
  title: string;
  thread: string | null;
  startedAt: string;
  endedAt: string | null;
}>;
export type RunGroup = Readonly<{ id: string; name: string; runs: readonly RunRow[] }>;

const newestFirst = (a: RunRow, b: RunRow) => b.startedAt.localeCompare(a.startedAt);

export const savesGroup = ":saves";

function groupOf(run: RunRow) {
  if (run.workflow === "orchestra-save") return savesGroup;
  if (run.workflow !== "orchestra") return null;
  return run.tags.find((tag) => tag.startsWith("orch:"))?.slice(5) ?? "";
}

function groupName(snapshot: Snapshot | null, id: string) {
  if (id === savesGroup) return "Designer saves";
  return findOrchestration(snapshot, id)?.name ?? (id === "" ? "Unknown orchestration" : id);
}

export function groupRuns(runs: readonly RunRow[], snapshot: Snapshot | null): RunGroup[] {
  const byId = new Map<string, RunRow[]>();
  for (const orchestration of snapshot?.orchestrations ?? [])
    if (!orchestration.archived) byId.set(orchestration.id, []);
  for (const run of runs) {
    const id = groupOf(run);
    if (id === null) continue;
    byId.set(id, [...(byId.get(id) ?? []), run]);
  }
  const groups = [...byId].map(([id, list]) => ({
    id,
    name: groupName(snapshot, id),
    runs: list.toSorted(newestFirst),
  }));
  const latest = (group: RunGroup) => group.runs[0]?.startedAt ?? "";
  return groups.toSorted((a, b) => latest(b).localeCompare(latest(a)));
}

export type FlowLoop = Readonly<{
  outcome: string;
  to: string;
  toNode: string;
  toKind: string;
  back: boolean;
  limit?: number;
}>;
export type FlowStep = Readonly<{
  node: string;
  label: string;
  kind: string;
  agents: readonly SnapshotAgent[];
  next: string | null;
  loops: readonly FlowLoop[];
}>;

export function flowOf(orchestration: SnapshotOrchestration): FlowStep[] {
  const route = orchestration.route;
  const position = new Map(route.map((stop, index) => [stop.node, index]));
  return route.map((stop) => {
    const forward = stop.edges.find((item) => item.repeat === undefined);
    const loops = stop.edges
      .filter((item) => item !== forward)
      .map((item) => {
        const target = route[position.get(item.to) ?? -1];
        const loop = {
          outcome: item.outcome,
          to: target?.label ?? item.to,
          toNode: item.to,
          toKind: target?.kind ?? "",
          back: item.repeat !== undefined,
        };
        return item.limit === undefined ? loop : { ...loop, limit: item.limit };
      });
    const agents = stop.agents.flatMap((role) => {
      const found = orchestration.agents.find((item) => item.role === role);
      return found ? [found] : [];
    });
    return {
      node: stop.node,
      label: stop.label,
      kind: stop.kind,
      agents,
      next: forward?.outcome ?? null,
      loops,
    };
  });
}

function bindingOf(value: unknown) {
  return model(value) ?? null;
}

function pickedModels(picked: Readonly<Record<string, unknown>>) {
  const models: Record<string, Model> = {};
  for (const [key, value] of Object.entries(picked)) {
    const binding = bindingOf(value);
    if (key.startsWith("role:") && binding) models[key.slice(5)] = binding;
  }
  return Object.keys(models).length > 0 ? models : undefined;
}

export function runModels(intake: unknown, stored: unknown) {
  const document = isRecord(stored) ? stored.document : undefined;
  const picked = isRecord(intake) && isRecord(intake.models) ? intake.models : {};
  if (!isRecord(document) || !Array.isArray(document.roles) || !isRecord(document.modelSlots))
    return pickedModels(picked);
  const slots = document.modelSlots;
  const models: Record<string, Model | null> = {};
  for (const role of document.roles) {
    if (!isRecord(role) || typeof role.id !== "string" || !isRecord(role.model)) continue;
    const slot = typeof role.model.primary === "string" ? role.model.primary : "";
    models[role.id] =
      bindingOf(picked["role:" + role.id]) ?? bindingOf(picked[slot]) ?? bindingOf(slots[slot]);
  }
  return models;
}

export type AgentNames = Readonly<Record<string, Readonly<Record<string, string>>>>;

export const maxNickname = 40;

const starterNames: Readonly<Record<string, string>> = {
  analyst: "Maya",
  planner: "Noah",
  implementer: "Leo",
  reviewer: "Sara",
  staff: "Alex",
  functional: "Omar",
  ux: "Lina",
  regression: "Adam",
  reporter: "Nora",
};

export function agentLabel(agent: SnapshotAgent) {
  return agent.nickname ? agent.nickname + " (" + agent.name + ")" : agent.name;
}

export function cleanNickname(text: string) {
  return text
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxNickname);
}

function nicknameOf(orchestration: SnapshotOrchestration, role: string, names: AgentNames) {
  const chosen = Object.hasOwn(names, orchestration.id) ? names[orchestration.id] : undefined;
  const stored = chosen && Object.hasOwn(chosen, role) ? chosen[role] : undefined;
  if (typeof stored === "string") return cleanNickname(stored);
  const fallback = Object.hasOwn(starterNames, role) ? starterNames[role] : undefined;
  return orchestration.starter ? (fallback ?? "") : "";
}

export function withNames(snapshot: Snapshot | null, names: AgentNames): Snapshot | null {
  if (!snapshot) return null;
  const orchestrations = snapshot.orchestrations.map((orchestration) => ({
    ...orchestration,
    agents: orchestration.agents.map((agent) => {
      const nickname = nicknameOf(orchestration, agent.role, names);
      return nickname ? { ...agent, nickname } : agent;
    }),
  }));
  return { ...snapshot, orchestrations };
}

export function renamed(names: AgentNames, orchestration: string, role: string, text: string) {
  return { ...names, [orchestration]: { ...names[orchestration], [role]: cleanNickname(text) } };
}

export type AgentModels = Readonly<Record<string, Readonly<Record<string, Model>>>>;

function ownValue<T>(record: Readonly<Record<string, T>> | undefined, key: string) {
  return record && Object.hasOwn(record, key) ? record[key] : undefined;
}

export function withModels(snapshot: Snapshot | null, overrides: AgentModels): Snapshot | null {
  if (!snapshot) return null;
  const orchestrations = snapshot.orchestrations.map((orchestration) => {
    const chosen = ownValue(overrides, orchestration.id);
    return {
      ...orchestration,
      agents: orchestration.agents.map((agent) => {
        const custom = model(ownValue(chosen, agent.role));
        return custom ? { ...agent, model: custom, defined: agent.model } : agent;
      }),
    };
  });
  return { ...snapshot, orchestrations };
}

export function customModels(orchestration: SnapshotOrchestration): Record<string, Model> {
  const models: Record<string, Model> = {};
  for (const agent of orchestration.agents)
    if (agent.defined !== undefined && agent.model) models[agent.role] = agent.model;
  return models;
}

export function withAgentModel(
  overrides: AgentModels,
  orchestration: string,
  role: string,
  chosen: Model | null,
): AgentModels {
  const kept = Object.entries(ownValue(overrides, orchestration) ?? {}).filter(
    ([key]) => key !== role,
  );
  const added =
    chosen === null ? [] : [[role, { instanceId: chosen.instanceId, model: chosen.model }]];
  return { ...overrides, [orchestration]: Object.fromEntries([...kept, ...added]) };
}
