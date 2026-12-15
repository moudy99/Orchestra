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
}) {
  const hash = sha256(input.request);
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
    "Before anything else, read and follow " + input.entry,
  ].join("\n");
}

export function parseCall(text: string): Parsed {
  const lines = text.split("\n");
  const head = lines[0] ?? "";
  if (!head.startsWith("🎼 Orchestra · ")) return { ok: false, reason: "not a call" };
  const markers = lines.filter((line) => line.startsWith("--- orchestra-call "));
  if (markers.length !== 1) return { ok: false, reason: "expected one call marker" };
  const index = lines.indexOf(markers[0]);
  const ticket = markers[0].slice("--- orchestra-call ".length, -" ---".length);
  if (!ticketRule.test(ticket)) return { ok: false, reason: "bad ticket" };
  const callLines = lines.filter((line) => line.startsWith("orchestra-call v1 · "));
  if (callLines.length !== 1) return { ok: false, reason: "expected one call line" };
  const call = lines[index + 1] ?? "";
  const parsed = callLine.exec(call);
  if (!parsed) return { ok: false, reason: "bad call line" };
  if (parsed[1] !== ticket) return { ok: false, reason: "ticket does not match its marker" };
  const request = lines.slice(1, index).join("\n");
  if (sha256(request) !== parsed[5]) return { ok: false, reason: "request hash does not match" };
  return {
    ok: true,
    call: {
      orchestration: parsed[2],
      revision: Number(parsed[3]),
      thread: parsed[4],
      ticket,
      request,
      requestSha256: parsed[5],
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
  for (let block = 0; block < blocks; block++) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(block * 64 + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + s1 + ch + k[i] + w[i]) >>> 0;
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
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }
  return h.map((value) => value.toString(16).padStart(8, "0")).join("");
}

export type Model = Readonly<{ instanceId: string; model: string }>;
export type SnapshotAgent = Readonly<{
  role: string;
  name: string;
  permission: string;
  model: Model | null;
}>;
export type SnapshotOrchestration = Readonly<{
  id: string;
  name: string;
  revision: number;
  archived: boolean;
  damaged: boolean;
  starter: boolean;
  approval: "always" | "follow-thread";
  agents: readonly SnapshotAgent[];
  route?: readonly SnapshotNode[];
  limits?: Readonly<Record<string, number>>;
  budgets?: Readonly<Record<string, number>>;
  updatedAt?: string;
}>;
export type SnapshotNode = Readonly<{
  node: string;
  label: string;
  kind: string;
  agents: readonly string[];
  edges: readonly { outcome: string; to: string; repeat?: string; limit?: number }[];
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
  return { role: value.role, name: value.name, permission: value.permission, model: binding };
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
  return {
    id: value.id,
    name: value.name,
    revision: value.revision,
    archived: value.archived === true,
    damaged: value.damaged === true,
    starter: value.starter === true,
    approval: value.approval,
    agents,
    route: Array.isArray(value.route) ? (value.route as SnapshotNode[]) : [],
    limits: isRecord(value.limits) ? (value.limits as Record<string, number>) : {},
    budgets: isRecord(value.budgets) ? (value.budgets as Record<string, number>) : {},
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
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
  const orchestra = runs.filter((run) => run.workflow === "orchestra");
  if (orchestra.length > 0) {
    return orchestra.reduce((best, run) => (run.startedAt > best.startedAt ? run : best));
  }
  if (!ticket) return null;
  const tag = "ticket:" + ticket;
  return runs.find((run) => run.tags.includes(tag)) ?? null;
}

export type Step = Readonly<{
  id: string;
  label: string;
  state: "pending" | "running" | "waiting" | "done" | "failed";
  outcome?: string;
  model?: Model | null;
}>;

export type Question = Readonly<{ id: string; title: string; policy?: string; answered?: boolean }>;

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
}>;

const doneStep = /^n-(.+)-(\d+)-done$/;

export type Notice = Readonly<{
  key: string;
  label: string;
  detail: string;
  model?: Model | null;
  tone: "info" | "working" | "waiting" | "done" | "stopped";
}>;

export function noticesOf(detail: RunDetail, snapshot: Snapshot | null): Notice[] {
  const names = new Map<string, string>();
  for (const item of snapshot?.orchestrations ?? []) {
    for (const person of item.agents) names.set(person.role, person.name);
  }
  const notices: Notice[] = [];
  for (const step of detail.steps) {
    const match = doneStep.exec(step.id);
    if (match) {
      const role = match[1];
      notices.push({
        key: step.id,
        label: (names.get(role) ?? role) + " completed",
        detail: step.label + " · " + (step.outcome ?? "done"),
        model: step.model ?? null,
        tone: "done",
      });
      continue;
    }
    if (step.state === "running") {
      const role = step.id.startsWith("n-") ? step.id.slice(2).split("-")[0] : step.label;
      notices.push({
        key: step.id,
        label: (names.get(role) ?? role) + " is working…",
        detail: step.label,
        model: step.model ?? null,
        tone: "working",
      });
    }
  }
  const open = detail.questions.filter((question) => question.answered !== true);
  for (const question of open) {
    notices.push({
      key: "question-" + question.id,
      label: "Orchestra needs you · " + question.title,
      detail: "Answer",
      tone: "waiting",
    });
  }
  if (detail.run.state === "completed") {
    notices.push({
      key: "final",
      label: "Orchestra finished · completed",
      detail: "",
      tone: "done",
    });
  } else if (detail.run.state === "failed" || detail.run.state === "cancelled") {
    notices.push({
      key: "final",
      label: "Orchestra stopped · " + (detail.run.reason ?? detail.run.state),
      detail: "",
      tone: "stopped",
    });
  }
  return notices;
}

export function currentNode(detail: RunDetail) {
  const running = detail.steps.find((step) => step.state === "running");
  if (running)
    return running.id.startsWith("n-") ? running.id.slice(2).split("-")[0] : running.label;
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
  if (!entry || entry.approved) return null;
  if (threadMode !== "auto" && threadMode !== "full-access") return null;
  const open = detail.questions.filter((question) => question.answered !== true);
  if (open.length !== 1) return null;
  const [question] = open;
  if (question.policy !== "follow-thread") return null;
  const tag = (name: string) => detail.run.tags.find((value) => value.startsWith(name + ":"));
  if (entry.ticket && tag("ticket") !== "ticket:" + entry.ticket) return null;
  if (tag("orchestration") !== "orchestration:" + entry.orchestration) return null;
  if (tag("revision") !== "revision:" + entry.revision) return null;
  if (entry.requestSha256 && tag("request") !== "request:" + entry.requestSha256) return null;
  if (entry.project && tag("project") && tag("project") !== "project:" + entry.project) return null;
  return question.id;
}

export type SendContext = Readonly<{
  enabled: boolean;
  promptRef: { current: string };
  applyPromptReplacementStable: (start: number, end: number, text: string) => void;
  environmentId: string;
  activeThreadId: string | null;
  activeThread: { readonly latestUserMessageAt: string | null } | null;
  routeKind: string;
  draftId: string | null;
  gitCwd: string | null;
  snapshot: Snapshot | null;
  defaultId: string | null;
  threadEntry: ThreadEntry | null;
  entry: string;
  now: Date;
  random: () => number;
  store: (entry: ThreadEntry) => void;
}>;

export function orchestraBeforeSend(context: SendContext): "send" | "cancel" {
  const prompt = context.promptRef.current;
  const start = shouldStart({
    enabled: context.enabled,
    routeKind: context.routeKind,
    latestUserMessageAt: context.activeThread?.latestUserMessageAt ?? null,
    prompt,
  });
  if (!start) return "send";
  const id = context.threadEntry?.orchestration ?? context.defaultId;
  const orchestration = findOrchestration(context.snapshot, id);
  if (!orchestration) return "cancel";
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
  });
  context.applyPromptReplacementStable(0, prompt.length, text);
  context.store({
    orchestration: orchestration.id,
    revision: orchestration.revision,
    ticket,
    requestSha256: text
      .slice(text.lastIndexOf("request sha256:") + "request sha256:".length)
      .split("\n")[0],
    project: context.gitCwd ?? undefined,
    startedAt: context.now.toISOString(),
  });
  return "send";
}

export type SlashContext = Readonly<{
  applyPromptReplacement: (start: number, end: number, text: string) => void;
  prompt: string;
  setComposerHighlightedItemId: (id: string | null) => void;
}>;

const designer = [
  "🎼 Orchestra design",
  "Create an orchestration for the following work. Ask me the questions you need before you write it.",
  "",
];

export function orchestraSlash(command: string, context: SlashContext): boolean {
  if (command !== "add-orch" && command !== "edit-orch") return false;
  const text = designer.join("\n");
  context.applyPromptReplacement(0, context.prompt.length, text);
  context.setComposerHighlightedItemId(null);
  return true;
}

export function visibleOrchestrations(snapshot: Snapshot | null) {
  return (snapshot?.orchestrations ?? []).filter((item) => !item.archived && !item.damaged);
}

export function defaultStatus(snapshot: Snapshot | null, savedId: string | null) {
  const starter = snapshot?.orchestrations.find((item) => item.starter) ?? null;
  const chosen = findOrchestration(snapshot, savedId);
  if (chosen && !chosen.archived && !chosen.damaged) return { ok: true, chosen, starter };
  if (savedId === null) return { ok: true, chosen: starter, starter };
  return { ok: false, chosen: starter, starter };
}

export function routeRows(orchestration: SnapshotOrchestration | null) {
  const names = new Map((orchestration?.agents ?? []).map((agent) => [agent.role, agent.name]));
  return (orchestration?.route ?? []).map((node) => ({
    node: node.node,
    label: node.label,
    kind: node.kind,
    agents: node.agents.map((role) => names.get(role) ?? role),
    edges: node.edges.map((edge) => ({
      outcome: edge.outcome,
      to: edge.to,
      repeat: edge.repeat,
      limit: edge.limit,
    })),
  }));
}

export function limitsRows(orchestration: SnapshotOrchestration | null) {
  const rows: { key: string; kind: "limit" | "budget"; value: number }[] = [];
  for (const [key, value] of Object.entries(orchestration?.limits ?? {}))
    rows.push({ key, kind: "limit", value });
  for (const [key, value] of Object.entries(orchestration?.budgets ?? {}))
    rows.push({ key, kind: "budget", value });
  return rows.sort((left, right) => left.key.localeCompare(right.key));
}

export function historyOf(runs: readonly Run[], orchestrationId: string, revision?: number) {
  const idTag = "orchestration:" + orchestrationId;
  return runs
    .filter((run) => run.tags.includes(idTag))
    .filter((run) => revision === undefined || run.tags.includes("revision:" + revision))
    .slice()
    .sort((left, right) => (left.startedAt < right.startedAt ? 1 : -1));
}

export function editCommand(orchestrationId: string) {
  return "/edit-orch " + orchestrationId;
}
