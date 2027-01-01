import { createHash, randomUUID } from "node:crypto";
import {
  appendFileSync,
  chmodSync,
  existsSync,
  linkSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  statfsSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { connect, createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { buttonFingerprint } from "../extension/interface/fingerprint.mjs";
import type { InstallDeps } from "../installer/windows/install.ts";
import { orchestraRoot, type Architecture } from "../installer/windows/manifest.ts";
import { hostTag, type Worker } from "../installer/windows/preflight.ts";
import type { UninstallDeps } from "../installer/windows/uninstall.ts";
import type { EvidenceItem } from "../installer/windows/verify-removal.ts";
import type { HostSnapshot, Registration } from "../installer/windows/verify.ts";

export type Places = Readonly<{
  root: string;
  t3Home: string;
  hostVersion: string;
  serverVersion: string;
  threadReader?: boolean;
  architecture: Architecture;
  cli: (args: readonly string[]) => string | undefined;
  stopRuns: boolean;
}>;
type Visit = (key: string, path: string, link: boolean) => void;

export const workflowName = "orchestra-full-team";
export const interfaceMarker = "orchestra-interface.json";
export type Workflow = Readonly<{ name: string; file: string; legacy: boolean; needs: string }>;
export const workflows: readonly Workflow[] = [
  { name: "orchestra", file: "orchestra.ts", legacy: false, needs: "lib/adapters/t3/orchestra.js" },
  {
    name: "orchestra-save",
    file: "orchestra-save.ts",
    legacy: false,
    needs: "bin/orchestra-save.mjs",
  },
  { name: workflowName, file: workflowName + ".ts", legacy: true, needs: "" },
];
const workflowFile = workflowName + ".ts";
const workflowFiles = workflows.map((workflow) => workflow.file);
const generated = ["active", "build", "interface"];
const activeFiles = [
  "conduct.md",
  "designer.md",
  "orchestra-run.cmd",
  "orchestra-lib.cmd",
  "orchestra-run",
  "orchestra-lib",
  "start",
  "bin/orchestra-run.cjs",
  "bin/orchestra-lib.cjs",
  "lib/full-team.v2.json",
  "lib/dev-squad.v2.json",
];
const posixLaunchers = new Set(["orchestra-run", "orchestra-lib", "start"]);
const unsettled = ["running", "waiting", "paused"];
const pageSize = 500;
const marker = /^const orchestra = (\{.*\});$/m;
const versionName = /^\d+\.\d+\.\d+(-dev\.\d+)?$/;
const registrationName = /^[a-z0-9.-]+$/;
const runName = /^[A-Za-z0-9_-]+$/;

export function digest(text: string) {
  return "sha256:" + createHash("sha256").update(text, "latin1").digest("hex");
}

function read(path: string) {
  return readFileSync(path, "latin1");
}

function makeExecutable(path: string) {
  if (process.platform !== "win32" && posixLaunchers.has(basename(path))) chmodSync(path, 0o755);
}

function entry(path: string) {
  return lstatSync(path, { throwIfNoEntry: false });
}

export function unlinked(places: Places, path: string) {
  let current = places.root;
  for (const part of ["", ...relative(places.root, path).split(sep)]) {
    current = join(current, part);
    if (entry(current)?.isSymbolicLink())
      throw new Error("Refusing a redirected location: " + current);
  }
  return path;
}

function inside(places: Places, path: string) {
  const parts = path.split("/");
  if (parts[0] !== orchestraRoot || parts.length < 2 || parts.includes(".."))
    throw new Error("Refusing a path outside the Orchestra folder: " + path);
  return unlinked(places, join(places.root, ...parts.slice(1)));
}

function walk(folder: string, prefix: string, visit: Visit, skip: readonly string[] = []) {
  if (!existsSync(folder)) return;
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (skip.includes(entry.name)) continue;
    const path = join(folder, entry.name);
    const key = prefix + "/" + entry.name;
    if (entry.isSymbolicLink()) visit(key, path, true);
    else if (entry.isDirectory()) walk(path, key, visit);
    else visit(key, path, false);
  }
}

function shimPath(places: Places, file = workflowFile) {
  return join(places.t3Home, "workflows", file);
}

function shimPaths(places: Places) {
  return workflowFiles.map((file) => shimPath(places, file));
}

function marked(text: string) {
  try {
    const { registrationId, version } = JSON.parse(marker.exec(text)?.[1] ?? "") as Registration;
    const named = registrationName.test(registrationId) && versionName.test(version);
    return named ? { registrationId, version } : undefined;
  } catch {
    return undefined;
  }
}

const gitImport = "import { containsCommit, resolveCommit";

function earlierForms(text: string, version: string) {
  if (version !== "2.0.0") return [text];
  const beforeGitCheck = text
    .replace(gitImport + ", workingState }", gitImport + " }")
    .replace("state: workingState, ", "");
  return [text, beforeGitCheck];
}

function owned(places: Places, file: string, registrationId: string, version: string) {
  const text = readFileSync(shimPath(places, file), "utf8");
  const found = marked(text);
  if (!found) return false;
  return earlierForms(shim(places, registrationId, version, file), version).includes(text);
}

function registrations(places: Places): Registration[] {
  const present = workflowFiles.filter((file) => entry(shimPath(places, file))?.isFile());
  if (!present.length) return [];
  const first = marked(readFileSync(shimPath(places, present[0]), "utf8"));
  if (!first) return [];
  const every = present.every((file) => owned(places, file, first.registrationId, first.version));
  if (!every) return [];
  return [{ registrationId: first.registrationId, version: first.version, active: true }];
}

export function partialLayout(places: Places) {
  const [mine] = registrations(places);
  if (!mine) return [];
  const present = new Set(workflowFiles.filter((file) => entry(shimPath(places, file))?.isFile()));
  return shipped(places, mine.version)
    .map((workflow) => workflow.file)
    .filter((file) => !present.has(file));
}

export function foreignWorkflow(places: Places) {
  const present = shimPaths(places).filter((path) => entry(path)?.isFile());
  if (!present.length || registrations(places).length) return undefined;
  return present[0];
}

export function snapshotFiles(places: Places): Readonly<Record<string, string>> {
  return snapshot(places).files;
}

export function hostWorkers(places: Places): readonly Worker[] {
  return workers(places);
}

function snapshot(places: Places): HostSnapshot {
  unlinked(places, places.root);
  const files: Record<string, string> = {};
  const add: Visit = (key, path, link) => {
    if (!link) files[key] = digest(read(path));
  };
  walk(places.root, orchestraRoot, add, generated);
  walk(join(places.t3Home, "workflows"), "T3/workflows", add, workflowFiles);
  const settings = join(places.t3Home, "userdata", "settings.json");
  if (existsSync(settings)) add("T3/settings.json", settings, false);
  const disk = statfsSync(dirname(places.root));
  return {
    desktop: places.hostVersion,
    server: places.serverVersion,
    threadReader: places.threadReader === true,
    architecture: places.architecture,
    freeBytes: Number(disk.bavail) * Number(disk.bsize),
    files,
    preferences: {},
    updateChannel: "",
    sessions: [],
    registrations: registrations(places),
    partial: partialLayout(places),
  };
}

export function shim(places: Places, registrationId: string, version: string, file = workflowFile) {
  const lib = join(places.root, "versions", version, "lib");
  const url = (...parts: string[]) => JSON.stringify(pathToFileURL(join(lib, ...parts)).href);
  if (file === "orchestra-save.ts")
    return [
      "import { defineOrchestraSave } from " +
        JSON.stringify(
          pathToFileURL(join(places.root, "versions", version, "bin", "orchestra-save.mjs")).href,
        ) +
        ";",
      "",
      "const orchestra = " + JSON.stringify({ registrationId, version }) + ";",
      "defineOrchestraSave({ T3, Effect, Schema, Option }, " + JSON.stringify(places.root) + ");",
      "",
    ].join("\n");
  if (file === "orchestra.ts")
    return [
      'import { readFileSync } from "node:fs";',
      "import { defineOrchestra } from " + url("adapters", "t3", "orchestra.js") + ";",
      "import { now, requestReader } from " + url("adapters", "t3", "requests.js") + ";",
      "import { containsCommit, resolveCommit, workingState } from " +
        url("adapters", "git", "head.js") +
        ";",
      "",
      "const orchestra = " + JSON.stringify({ registrationId, version }) + ";",
      "const requests = " + JSON.stringify(join(places.root, "data", "requests")) + ";",
      "const index = " +
        JSON.stringify(join(places.root, "data", "orchestrations", "library.json")) +
        ";",
      "",
      "const read = requestReader(requests);",
      "const library = (id, revision) => {",
      "  try {",
      '    const stored = JSON.parse(readFileSync(index, "utf8"));',
      "    return stored.revisions.find((r) => r.workflowId === id && r.revision === revision);",
      "  } catch {",
      "    return undefined;",
      "  }",
      "};",
      "const host = { read, commit: resolveCommit, contains: containsCommit, state: workingState, now, library };",
      "defineOrchestra({ T3, Effect, Schema, Option }, host);",
      "",
    ].join("\n");
  return [
    "import { defineFullTeam } from " + url("adapters", "t3", "full-team.js") + ";",
    "import { now, requestReader } from " + url("adapters", "t3", "requests.js") + ";",
    "import { containsCommit, resolveCommit } from " + url("adapters", "git", "head.js") + ";",
    "import team from " + url("full-team.json") + ' with { type: "json" };',
    "",
    "const orchestra = " + JSON.stringify({ registrationId, version }) + ";",
    "const requests = " + JSON.stringify(join(places.root, "data", "requests")) + ";",
    "",
    "const read = requestReader(requests);",
    "const host = { read, commit: resolveCommit, contains: containsCommit, now };",
    "defineFullTeam({ T3, Effect, Schema, Option }, team, host);",
    "",
  ].join("\n");
}

function shipped(places: Places, version: string) {
  const base = join(places.root, "versions", version);
  return workflows.filter((workflow) => workflow.legacy || existsSync(join(base, workflow.needs)));
}

function register(places: Places, registrationId: string, version: string) {
  const foreign = foreignWorkflow(places);
  if (foreign) throw new Error(foreign + " exists and was not written by Orchestra");
  const folder = join(places.t3Home, "workflows");
  mkdirSync(folder, { recursive: true });
  mkdirSync(unlinked(places, join(places.root, "data", "requests")), { recursive: true });
  mkdirSync(unlinked(places, join(places.root, "data", "drafts")), { recursive: true });
  const files = shipped(places, version).map((workflow) => workflow.file);
  for (const file of files) {
    const draft = installerFile(places, file + ".new");
    writeFileSync(draft, shim(places, registrationId, version, file), "utf8");
    renameSync(draft, shimPath(places, file));
  }
  for (const file of workflowFiles.filter((name) => !files.includes(name))) {
    const path = shimPath(places, file);
    if (entry(path)?.isFile() && marked(readFileSync(path, "utf8"))) rmSync(path);
  }
}

function selfTest(places: Places, stagedRoot: string) {
  try {
    const lib = join(inside(places, stagedRoot), "lib");
    const team = JSON.parse(readFileSync(join(lib, "full-team.json"), "utf8"));
    const workflow = readFileSync(join(lib, "adapters", "t3", "full-team.js"), "utf8");
    const engine = join(lib, "adapters", "t3", "orchestra.js");
    const engineOk = !existsSync(engine) || readFileSync(engine, "utf8").includes('"orchestra"');
    return (
      team.entry === "interview" &&
      team.steps.length === 9 &&
      workflow.includes(workflowName) &&
      engineOk
    );
  } catch {
    return false;
  }
}

function installerFolder(places: Places) {
  const folder = join(places.root, "data", "installer");
  mkdirSync(unlinked(places, join(folder, "manifests")), { recursive: true });
  return folder;
}

function installerFile(places: Places, ...parts: string[]) {
  return unlinked(places, join(installerFolder(places), ...parts));
}

function journal(places: Places, entry: object) {
  const line = JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n";
  appendFileSync(installerFile(places, "journal.jsonl"), line, "utf8");
}

export function installDeps(places: Places): InstallDeps {
  return {
    host: async () => snapshot(places),
    write: async (path, text) => {
      const target = inside(places, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, text, "latin1");
      makeExecutable(target);
    },
    remove: async (path) => rmSync(inside(places, path), { force: true }),
    register: async (registrationId, version) => register(places, registrationId, version),
    activate: async () => undefined,
    selfTest: async (_manifest, stagedRoot) => selfTest(places, stagedRoot),
    remember: async (manifest) => {
      const path = installerFile(places, "manifests", manifest.version + ".json");
      writeFileSync(path, JSON.stringify(manifest, null, 2), "utf8");
    },
    record: async (registrationId, step) => journal(places, { registrationId, step }),
    hash: digest,
    ensureModes: async (paths) => {
      for (const path of paths) makeExecutable(inside(places, path));
    },
  };
}

function listed(places: Places, status: string) {
  const limit = String(pageSize);
  const text = places.cli(["workflow", "list", "--json", "--status", status, "--limit", limit]);
  const runs = JSON.parse(text ?? "") as { runId: string; workflow: string }[];
  if (runs.length >= pageSize) throw new Error("More runs than one page");
  return runs.filter((run) => workflows.some((workflow) => workflow.name === run.workflow));
}

function workers(places: Places): Worker[] {
  try {
    const runs = unsettled.flatMap((status) => listed(places, status));
    return runs.map((run) => ({ workerId: run.runId, owned: true, state: "running" }));
  } catch {
    return [{ workerId: "t3-workflow-list", owned: true, state: "uncertain" }];
  }
}

function links(places: Places) {
  const found: string[] = [];
  walk(places.root, orchestraRoot, (key, _path, link) => {
    if (link) found.push(key);
  });
  return found;
}

function removeOwned(places: Places, path: string, expected: string) {
  const target = join(places.root, ...path.split("/").slice(1));
  try {
    inside(places, path);
  } catch {
    return "redirected";
  }
  if (!entry(target)) return "missing";
  if (digest(read(target)) !== expected) return "changed";
  unlinkSync(target);
  return "removed";
}

function unregister(places: Places, registrationId: string, version: string) {
  const present = workflowFiles.filter((file) => entry(shimPath(places, file))?.isFile());
  if (!present.length) return "removed";
  for (const file of present) {
    if (!owned(places, file, registrationId, version)) return "changed";
  }
  for (const file of present) unlinkSync(shimPath(places, file));
  return "removed";
}

function requests(places: Places): EvidenceItem[] {
  const items: EvidenceItem[] = [];
  const folder = unlinked(places, join(places.root, "data", "requests"));
  walk(folder, "requests", (key, path, link) => {
    if (!link) items.push({ evidenceId: key, digest: digest(read(path)) });
  });
  return items;
}

function removeRequests(places: Places, items: readonly EvidenceItem[]) {
  const current = new Map(requests(places).map((item) => [item.evidenceId, item.digest]));
  const removable = items.filter((item) => current.get(item.evidenceId) === item.digest);
  for (const item of removable)
    unlinkSync(unlinked(places, join(places.root, "data", item.evidenceId)));
  return removable.map((item) => item.evidenceId);
}

const leases = new Map<string, Server>();

type ListenResult = Readonly<{ server: Server }> | Readonly<{ error: NodeJS.ErrnoException }>;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function listen(address: string): Promise<ListenResult> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", (error: NodeJS.ErrnoException) => resolve({ error }));
    server.listen(address, () => {
      server.unref();
      resolve({ server });
    });
  });
}

function close(server: Server) {
  return new Promise<void>((resolve) => server.close(() => resolve()));
}

function occupied(address: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(address);
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(1_000, () => finish(true));
    socket.once("connect", () => finish(true));
    socket.once("error", (error: NodeJS.ErrnoException) =>
      finish(error.code !== "ECONNREFUSED" && error.code !== "ENOENT"),
    );
  });
}

function lockName(places: Places) {
  const hash = createHash("sha256").update(places.root).digest("hex");
  return "orc-" + hash.slice(0, 24) + ".sock";
}

export function lockAddress(places: Places) {
  const hash = createHash("sha256").update(places.root).digest("hex");
  if (process.platform === "win32") return "\\\\.\\pipe\\orchestra-setup-" + hash;
  const name = lockName(places);
  for (const folder of [tmpdir(), "/tmp"]) {
    const address = join(folder, name);
    if (Buffer.byteLength(address) <= 100 && existsSync(folder)) return address;
  }
  return join(tmpdir(), name);
}

function guardAlive(pid: number) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

type Guard = Readonly<{ pid: number; token: string }>;

function guardHolder(path: string): Guard | undefined {
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<Guard>;
    if (typeof parsed.pid !== "number" || typeof parsed.token !== "string") return undefined;
    return { pid: parsed.pid, token: parsed.token };
  } catch {
    return undefined;
  }
}

function guardOurs(guard: string, token: string) {
  const holder = guardHolder(guard);
  return holder !== undefined && holder.pid === process.pid && holder.token === token;
}

function publishGuard(guard: string, token: string) {
  const temporary = guard + ".new-" + process.pid + "-" + randomUUID();
  const content = JSON.stringify({ pid: process.pid, token });
  try {
    writeFileSync(temporary, content, { flag: "wx" });
    linkSync(temporary, guard);
    return "held";
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EEXIST" ? "busy" : "failed";
  } finally {
    rmSync(temporary, { force: true });
  }
}

function removeStaleGuard(guard: string, expected: Guard) {
  const current = guardHolder(guard);
  if (!current || current.token !== expected.token || current.pid !== expected.pid) return;
  if (guardAlive(current.pid)) return;
  try {
    unlinkSync(guard);
  } catch {
    // Another setup removed the stale guard first.
  }
}

async function takeGuard(guard: string) {
  const token = process.pid + ":" + randomUUID();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const result = publishGuard(guard, token);
    if (result === "held") return token;
    if (result === "failed") return undefined;
    const holder = guardHolder(guard);
    if (!holder) return undefined;
    if (guardAlive(holder.pid)) return undefined;
    removeStaleGuard(guard, holder);
    await wait(10);
  }
  return undefined;
}

function releaseGuard(guard: string, token: string) {
  if (!guardOurs(guard, token)) return;
  try {
    unlinkSync(guard);
  } catch {
    // The guard is already gone.
  }
}

type Cleaned =
  | Readonly<{ kind: "lease"; server: Server }>
  | Readonly<{ kind: "retry" }>
  | Readonly<{ kind: "refused" }>;

async function replaceStale(guard: string, token: string, address: string): Promise<Cleaned> {
  if (!guardOurs(guard, token)) return { kind: "refused" };
  if (await occupied(address)) return { kind: "refused" };
  if (!guardOurs(guard, token)) return { kind: "refused" };
  const stale = lstatSync(address, { throwIfNoEntry: false });
  if (stale === undefined) return { kind: "retry" };
  if (!stale.isSocket()) return { kind: "refused" };
  try {
    unlinkSync(address);
  } catch {
    return { kind: "refused" };
  }
  const retry = await listen(address);
  if (!("server" in retry)) return { kind: "refused" };
  if (!guardOurs(guard, token)) {
    await close(retry.server);
    return { kind: "refused" };
  }
  return { kind: "lease", server: retry.server };
}

function keep(lease: string, server: Server) {
  leases.set(lease, server);
  return lease;
}

async function acquire(lease: string, address: string): Promise<string | undefined> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const first = await listen(address);
    if ("server" in first) return keep(lease, first.server);
    if (process.platform === "win32" || first.error.code !== "EADDRINUSE") return undefined;
    const guard = address + ".guard";
    const token = await takeGuard(guard);
    if (!token) return undefined;
    try {
      const cleaned = await replaceStale(guard, token, address);
      if (cleaned.kind === "lease") return keep(lease, cleaned.server);
      if (cleaned.kind === "refused") return undefined;
    } finally {
      releaseGuard(guard, token);
    }
  }
  return undefined;
}

function lock(places: Places, holder: string) {
  return acquire(holder + ":" + randomUUID(), lockAddress(places));
}

function unlock(lease: string) {
  return new Promise<void>((resolve) => {
    const server = leases.get(lease);
    leases.delete(lease);
    if (server) server.close(() => resolve());
    else resolve();
  });
}

function manifests(places: Places) {
  const folder = join(installerFolder(places), "manifests");
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")));
}

export function uninstallDeps(places: Places): UninstallDeps {
  return {
    lock: (holder) => lock(places, holder),
    unlock,
    workers: async () => workers(places),
    stop: async (workerId) => {
      if (places.stopRuns && runName.test(workerId)) places.cli(["workflow", "cancel", workerId]);
    },
    host: async () => snapshot(places),
    links: async () => links(places),
    manifests: { list: async () => manifests(places) },
    removeOwned: async (path, expected) => removeOwned(places, path, expected),
    unregister: async (registrationId, version) => unregister(places, registrationId, version),
    evidence: async () => ({ scope: orchestraRoot + "/data/requests", items: requests(places) }),
    removeEvidence: async (items) => removeRequests(places, items),
    record: async (uninstall) => journal(places, { uninstall }),
    hash: digest,
  };
}

export function canReadThreads(cli: Places["cli"]) {
  const help = cli(["thread", "show", "--help"]) ?? "";
  return /(?:^|\s)--messages(?:\s|$)/.test(help) && /(?:^|\s)--json(?:\s|$)/.test(help);
}

export function activeEntry(places: Places) {
  return join(places.root, "active", "conduct.md");
}

export function writeActive(places: Places, version: string) {
  const copies = activeFiles.map((file) => {
    const parts = file.split("/");
    const source = unlinked(places, join(places.root, "versions", version, ...parts));
    return { target: join(places.root, "active", ...parts), text: readFileSync(source) };
  });
  for (const { target, text } of copies) {
    const draft = unlinked(places, target + ".new");
    mkdirSync(dirname(draft), { recursive: true });
    writeFileSync(draft, text);
  }
  for (const { target } of copies) {
    const destination = unlinked(places, target);
    renameSync(target + ".new", destination);
    makeExecutable(destination);
  }
}

function chosenFrontend(places: Places) {
  try {
    const settings = join(places.t3Home, "userdata", "desktop-settings.json");
    const parsed = JSON.parse(readFileSync(settings, "utf8")) as {
      customFrontend?: { directory?: unknown };
    };
    const folder = parsed.customFrontend?.directory;
    return typeof folder === "string" ? folder : undefined;
  } catch {
    // A desktop selection is optional, including on machines with only the CLI.
  }
}

export function frontendInUse(places: Places) {
  const folder = chosenFrontend(places);
  if (folder === undefined) return;
  const path = relative(join(places.root, "interface"), folder);
  return path.startsWith("..") || isAbsolute(path) ? undefined : folder;
}

type Built = Readonly<{ version?: string; fingerprint?: string }>;
export type SelectedButton = Built & Readonly<{ host: string; folder: string }>;

function fingerprintOf(places: Places, version: string) {
  try {
    return buttonFingerprint(unlinked(places, join(places.root, "versions", version, "interface")));
  } catch {
    return undefined;
  }
}

export function serves(places: Places, built: Built, version: string) {
  if (built.version !== undefined) return built.version === version;
  return built.fingerprint !== undefined && built.fingerprint === fingerprintOf(places, version);
}

export function selectedInterface(places: Places): SelectedButton | undefined {
  try {
    const folder = chosenFrontend(places);
    if (folder === undefined) return;
    const tag = relative(join(places.root, "interface"), folder);
    if (!hostTag(tag) || !entry(unlinked(places, join(folder, "index.html")))?.isFile()) return;
    const marker = unlinked(places, join(folder, interfaceMarker));
    const note = JSON.parse(readFileSync(marker, "utf8")) as {
      host?: unknown;
      entry?: unknown;
      fingerprint?: unknown;
    };
    if (typeof note.host !== "string" || !hostTag(note.host) || typeof note.entry !== "string")
      return;
    if (note.entry === activeEntry(places))
      return typeof note.fingerprint === "string"
        ? { host: note.host, fingerprint: note.fingerprint, folder }
        : undefined;
    const path = relative(join(places.root, "versions"), note.entry);
    const [version, file, ...rest] = path.split(sep);
    if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version) || file !== "conduct.md" || rest.length)
      return;
    return { host: note.host, version, folder };
  } catch {
    // An unreadable marker cannot identify the selected button.
  }
}

export function usesInterface(places: Places, version: string, rebuilt = false) {
  const selected = selectedInterface(places);
  if (!selected || !serves(places, selected, version)) return false;
  const target = join(places.root, "interface", places.hostVersion);
  return !rebuilt || relative(target, selected.folder) === "";
}

export function interfaceSource(places: Places, version: string) {
  const folder = join(places.root, "interface", places.hostVersion);
  try {
    const note = JSON.parse(
      readFileSync(unlinked(places, join(folder, interfaceMarker)), "utf8"),
    ) as {
      host?: string;
      builtFor?: string;
      entry?: string;
      fingerprint?: string;
    };
    const expected = join(places.root, "versions", version, "conduct.md");
    const shared = note.entry === activeEntry(places) && serves(places, note, version);
    const target = note.builtFor ?? note.host;
    const current = target === places.hostVersion && (note.entry === expected || shared);
    if (!current || !note.host || !hostTag(note.host)) return;
    if (entry(unlinked(places, join(folder, "index.html")))?.isFile()) return note.host;
  } catch {
    // A missing or invalid marker cannot be reused.
  }
}

export function interfaceReady(places: Places, version: string) {
  return interfaceSource(places, version) !== undefined;
}

export function removeGenerated(places: Places) {
  const removed: string[] = [];
  const builds = join(places.root, "interface");
  const mine = entry(builds)?.isDirectory()
    ? readdirSync(builds).filter((name) => existsSync(join(builds, name, interfaceMarker)))
    : [];
  const folders = [join(places.root, "active"), join(places.root, "build")];
  for (const path of [...folders, ...mine.map((name) => join(builds, name))]) {
    if (!entry(path)?.isDirectory()) continue;
    rmSync(path, { recursive: true, force: true });
    removed.push(path);
  }
  return removed;
}

function prune(folder: string) {
  if (!entry(folder)?.isDirectory()) return;
  for (const name of readdirSync(folder)) prune(join(folder, name));
  if (!readdirSync(folder).length) rmdirSync(folder);
}

export function sweep(places: Places) {
  prune(places.root);
}

export function tidy(places: Places, removeData: boolean) {
  const folder = unlinked(places, join(places.root, "data", "installer"));
  rmSync(join(folder, "manifests"), { recursive: true, force: true });
  if (removeData) rmSync(folder, { recursive: true, force: true });
  prune(places.root);
}
