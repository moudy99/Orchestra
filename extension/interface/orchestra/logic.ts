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
    cannotConduct,
  ].join("\n");
}

export const cannotConduct =
  "If you cannot read that file or cannot run commands, do not do the request yourself. Reply only: This model could not read Orchestra's instructions or run commands here, so it cannot lead this Orchestra run. If its shell needs sh on Windows, run npx @moudy99/orchestra install to put Git's bin folder on PATH, restart T3 Code and send again.";

const runtimeModes = ["full-access", "auto", "auto-accept-edits", "approval-required"];

export function modelsLine(models: Readonly<Record<string, Model>> | undefined) {
  const entries = Object.entries(models ?? {});
  if (entries.length === 0) return null;
  const keyed = Object.fromEntries(
    entries.map(([role, model]) => {
      const options = (model.options ?? []).map(({ id, value }) => ({ id, value: String(value) }));
      return [
        "role:" + role,
        {
          instanceId: model.instanceId,
          model: model.model,
          ...(options.length > 0 ? { options } : {}),
        },
      ];
    }),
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

export type ModelOption = Readonly<{ id: string; value: string | boolean }>;
export type Model = Readonly<{
  instanceId: string;
  model: string;
  options?: readonly ModelOption[];
}>;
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
  confirm?: boolean;
}>;
export type Snapshot = Readonly<{ schema: 1; orchestrations: readonly SnapshotOrchestration[] }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function model(value: unknown): Model | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (typeof value.instanceId !== "string" || typeof value.model !== "string") return undefined;
  return modelOf(value.instanceId, value.model, optionsOf(value.options));
}

function isOption(value: unknown): value is ModelOption {
  if (!isRecord(value) || typeof value.id !== "string") return false;
  return typeof value.value === "string" || typeof value.value === "boolean";
}

function optionsOf(value: unknown): readonly ModelOption[] {
  return Array.isArray(value) ? value.filter(isOption).map(({ id, value }) => ({ id, value })) : [];
}

export function modelOf(
  instanceId: string,
  model: string,
  options: readonly ModelOption[] = [],
): Model {
  return { instanceId, model, ...(options.length > 0 ? { options } : {}) };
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
  const node = {
    node: value.node,
    label: value.label,
    kind,
    agents,
    edges: edges as SnapshotEdge[],
  };
  return isRecord(value.settings) && value.settings.confirm === true
    ? { ...node, confirm: true }
    : node;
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

export function defaultOrchestrationId(snapshot: Snapshot | null, id: string | null) {
  const found = findOrchestration(snapshot, id);
  const builtInMissing = id === "dev-squad" && !found?.starter;
  return snapshot && (!found || builtInMissing) ? "full-team" : id;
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

export function shouldStart(input: { enabled: boolean; live: boolean; prompt: string }) {
  if (!input.enabled || input.live) return false;
  const prompt = input.prompt.trim();
  if (prompt.length === 0) return false;
  if (prompt.startsWith("/")) return false;
  return !prompt.startsWith(resumeHead + "\n") && parseCall(prompt).ok === false;
}

const resumeHead = "🎼 Orchestra · Continue";
const threadValue = /^[A-Za-z0-9][A-Za-z0-9:%._-]{0,399}$/;

function resumeMessage(context: SendContext, ticket: string, prompt: string) {
  const thread = context.activeThreadId;
  if (!thread || !threadValue.test(thread) || !ticketRule.test(ticket)) return null;
  const mode = context.runtimeMode ?? "inherit";
  if (mode !== "inherit" && !runtimeModes.includes(mode)) return null;
  return [
    resumeHead,
    prompt,
    "orchestra-resume v1 · ticket " +
      ticket +
      " · thread " +
      thread +
      " · mode " +
      mode +
      " · message sha256:" +
      sha256(prompt),
    entryHead + context.entry,
    cannotConduct,
  ].join("\n");
}

function quietResume(text: string, entry: string) {
  const lines = text.split("\n");
  if (lines.at(-1) !== cannotConduct || !ourEntry(lines.at(-2), entry)) return null;
  const match =
    /^orchestra-resume v1 · ticket (\S+) · thread (\S+) · mode (\S+) · message sha256:([a-f0-9]{64})$/.exec(
      lines.at(-3) ?? "",
    );
  if (!match || !ticketRule.test(match[1] ?? "") || !threadValue.test(match[2] ?? "")) return null;
  if (match[3] !== "inherit" && !runtimeModes.includes(match[3] ?? "")) return null;
  const request = lines.slice(1, -3).join("\n");
  return sha256(request) === match[4] ? { name: "Continue", request } : null;
}

export type SendContext = Readonly<{
  enabled: boolean;
  live: boolean;
  resumeTicket?: string | null | undefined;
  promptRef: { current: string };
  applyPromptReplacementStable: (start: number, end: number, text: string) => void;
  environmentId: string;
  activeThreadId: string | null;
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
  designer?: (prompt: string) => string | null;
  designing?: () => void;
}>;

export function orchestraBeforeSend(context: SendContext): "send" | "cancel" {
  const prompt = context.promptRef.current;
  const designer = context.designer?.(prompt) ?? null;
  if (designer !== null) {
    context.applyPromptReplacementStable(0, prompt.length, designer);
    context.designing?.();
    return "send";
  }
  if (!shouldStart({ enabled: context.enabled, live: context.live, prompt })) return "send";
  if (context.resumeTicket === null) return "cancel";
  if (context.resumeTicket !== undefined) {
    const message = resumeMessage(context, context.resumeTicket, prompt);
    if (message === null) return "cancel";
    context.applyPromptReplacementStable(0, prompt.length, message);
    return "send";
  }
  const id = context.threadEntry?.orchestration ?? context.defaultId;
  const orchestration = findOrchestration(context.snapshot, id);
  if (!orchestration || orchestration.damaged || orchestration.archived) return "cancel";
  const chosen = context.threadEntry?.orchestration === orchestration.id;
  const own = chosen ? context.threadEntry?.models : undefined;
  const picked = { ...customModels(orchestration), ...own };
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
    ...(own === undefined ? {} : { models: own }),
  });
  return "send";
}

export type RunRow = Readonly<{
  id: string;
  orchestration: string;
  status: string;
  title: string;
  thread: string | null;
  startedAt: string;
  endedAt: string | null;
}>;
export type RunGroup = Readonly<{ id: string; name: string; runs: readonly RunRow[] }>;

const newestFirst = (a: RunRow, b: RunRow) => b.startedAt.localeCompare(a.startedAt);

function groupName(snapshot: Snapshot | null, id: string) {
  return findOrchestration(snapshot, id)?.name ?? (id === "" ? "Unknown orchestration" : id);
}

export function groupRuns(runs: readonly RunRow[], snapshot: Snapshot | null): RunGroup[] {
  const byId = new Map<string, RunRow[]>();
  for (const orchestration of snapshot?.orchestrations ?? [])
    if (!orchestration.archived) byId.set(orchestration.id, []);
  for (const run of runs)
    byId.set(run.orchestration, [...(byId.get(run.orchestration) ?? []), run]);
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
  confirm: boolean;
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
      confirm: stop.confirm === true,
    };
  });
}

export function askedText(orchestration: SnapshotOrchestration) {
  return orchestration.route.some((stop) => stop.confirm)
    ? "You always approve the plan before anyone changes code"
    : "You are asked only when the analyst has open questions";
}

export type AgentNames = Readonly<Record<string, Readonly<Record<string, string>>>>;

export const maxNickname = 40;

const fullTeamNames: Readonly<Record<string, string>> = {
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

const libraryId = /^[a-z][a-z0-9-]{0,63}$/;
const plainPath = /^[\p{L}\p{N} _.~:()'\\/-]+$/u;

export type ArchivePlan = Readonly<{
  command: string;
  cwd: string;
  env: Readonly<Record<string, string>>;
}>;

function versionFolder(entry: string) {
  const folder = entry.replace(/[\\/]conduct\.md$/, "");
  return folder === entry || !plainPath.test(folder) ? null : folder;
}

const plainShell = { COLORTERM: "", T3CODE_TERMINAL_SHELL: "" };

export function archivePlan(entry: string, id: string): ArchivePlan | null {
  const folder = versionFolder(entry);
  if (folder === null || !libraryId.test(id)) return null;
  const root = folder.replaceAll("\\", "/");
  return {
    command: 'node "' + root + '/bin/orchestra-lib.cjs" archive ' + id,
    cwd: folder,
    env: { ORCHESTRA_LIB_STARTER: root + "/lib/full-team.v2.json", ...plainShell },
  };
}

export function stopPlan(entry: string, ticket: string, checkpoint?: number): ArchivePlan | null {
  const folder = versionFolder(entry);
  if (folder === null || !ticketRule.test(ticket)) return null;
  const root = folder.replaceAll("\\", "/");
  if (checkpoint !== undefined && (!Number.isSafeInteger(checkpoint) || checkpoint < 0))
    return null;
  const guard = checkpoint === undefined ? "" : " --checkpoint " + checkpoint;
  return {
    command: 'node "' + root + '/bin/orchestra-run.cjs" stop ' + ticket + " --thread-idle" + guard,
    cwd: folder,
    env: plainShell,
  };
}

export function gone(snapshot: Snapshot | null, id: string) {
  if (snapshot === null) return false;
  return snapshot.orchestrations.every((item) => item.id !== id || item.archived);
}

export type CommandOutcome = "done" | "unavailable" | "failed";

export type CommandPorts = Readonly<{
  open: () => Promise<boolean>;
  write: () => Promise<boolean>;
  close: () => Promise<unknown>;
  done: () => Promise<boolean>;
  pause: () => Promise<unknown>;
}>;

export async function runCommand(ports: CommandPorts, checks = 30): Promise<CommandOutcome> {
  try {
    if (!(await ports.open()) || !(await ports.write())) return "unavailable";
    for (let attempt = 0; attempt < checks; attempt += 1) {
      await ports.pause();
      if (!(await ports.done())) continue;
      await ports.pause();
      return "done";
    }
    return "failed";
  } finally {
    await ports.close();
  }
}

const agentTask = /[\\/]\.?orchestra[\\/]data[\\/]runs[\\/]orchestra-\d{8}-\d{4}-[a-z0-9]{4}[\\/]/i;

export function orchestraAgentTitle(
  item: Readonly<{ type: string; title?: string | null; prompt?: string }>,
  conducted: boolean,
): string | null {
  if (item.type !== "subagent") return null;
  const title = item.title?.trim() ?? "";
  if (!title.includes(" · ")) return null;
  return conducted || agentTask.test(item.prompt ?? "") ? title : null;
}

const agentStep = / · [a-z][a-z0-9-]{0,63}$/;

export function isOrchestraAgentCard(
  item: Readonly<{
    type: string;
    title?: string | null | undefined;
    prompt?: string | undefined;
    promptOmitted?: true | undefined;
  }>,
) {
  if (item.type !== "subagent" || !agentStep.test(item.title?.trim() ?? "")) return false;
  return item.promptOmitted === true || agentTask.test(item.prompt ?? "");
}

export function initials(name: string) {
  const person = name.replace(/\s*\(.*$/, "") || name;
  const parts = person.split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
  const fallback = Object.hasOwn(fullTeamNames, role) ? fullTeamNames[role] : undefined;
  return orchestration.starter && orchestration.id === "full-team" ? (fallback ?? "") : "";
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
    chosen === null ? [] : [[role, modelOf(chosen.instanceId, chosen.model, chosen.options)]];
  return { ...overrides, [orchestration]: Object.fromEntries([...kept, ...added]) };
}

const callHead = "🎼 Orchestra · ";
const entryHead = "Before anything else, read and follow ";
const plainValue = /^[\w.:/@+-]{0,128}$/;

function plainJson(value: unknown): boolean {
  if (typeof value === "string") return plainValue.test(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null) return true;
  if (Array.isArray(value)) return value.every(plainJson);
  if (typeof value !== "object") return false;
  return Object.entries(value).every(([key, item]) => plainValue.test(key) && plainJson(item));
}

function modelsOnly(line: string) {
  const head = "orchestra-models v1 · ";
  if (!line.startsWith(head)) return false;
  try {
    const parsed: unknown = JSON.parse(line.slice(head.length));
    return typeof parsed === "object" && !Array.isArray(parsed) && plainJson(parsed);
  } catch {
    return false;
  }
}

function modeOnly(line: string) {
  return runtimeModes.some((mode) => line === "orchestra-mode v1 · " + mode);
}

function plainEntry(parts: readonly string[]) {
  const lead = parts[0] === "" ? 1 + Number(parts[1] === "") : 0;
  return parts.slice(lead).every((part) => part !== "" && part !== "." && part !== "..");
}

function entryVersion(version: string) {
  return /^[0-9A-Za-z][0-9A-Za-z.-]*$/.test(version) && !version.includes("..");
}

function entryPath(path: string) {
  const parts = path.split(/[\\/]/);
  if (parts.length < 3 || !plainEntry(parts)) return null;
  const leaf = parts.at(-1) ?? "";
  if (parts.at(-2) === "active")
    return { root: parts.slice(0, -2), kind: "active" as const, version: "", leaf };
  if (parts.at(-3) === "versions") {
    const version = parts.at(-2) ?? "";
    if (!entryVersion(version)) return null;
    return { root: parts.slice(0, -3), kind: "versions" as const, version, leaf };
  }
  return null;
}

function separatorOf(path: string) {
  return path.includes("\\") ? "\\" : "/";
}

function ourEntry(line: string | undefined, entry: string) {
  if (line === entryHead + entry) return true;
  if (!line?.startsWith(entryHead)) return false;
  const citedLine = line.slice(entryHead.length);
  if (separatorOf(entry) !== separatorOf(citedLine)) return false;
  const expected = entryPath(entry);
  const cited = entryPath(citedLine);
  if (!expected || !cited) return false;
  if (expected.leaf !== cited.leaf) return false;
  if (expected.root.length !== cited.root.length) return false;
  if (expected.root.some((part, index) => part !== cited.root[index])) return false;
  return true;
}

export function quietCall(text: string, entry: string) {
  if (text.startsWith(resumeHead + "\n") && text.includes("\norchestra-resume v1 · "))
    return quietResume(text, entry);
  const parsed = parseCall(text);
  if (!parsed.ok) return null;
  const lines = text.split("\n");
  const tail = lines.slice(lines.indexOf(marker(parsed.call.ticket)) + 2);
  if (tail.at(-1) !== cannotConduct || !ourEntry(tail.at(-2), entry)) return null;
  const extra = tail.slice(0, -2);
  if (extra.length > 2 || !extra.every((line) => modelsOnly(line) || modeOnly(line))) return null;
  return { name: (lines[0] ?? "").slice(callHead.length), request: parsed.call.request };
}
