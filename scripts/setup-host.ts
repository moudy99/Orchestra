import { createHash, randomUUID } from "node:crypto";
import {
  appendFileSync,
  existsSync,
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
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { InstallDeps } from "../installer/windows/install.ts";
import { orchestraRoot, type Architecture } from "../installer/windows/manifest.ts";
import type { Worker } from "../installer/windows/preflight.ts";
import type { UninstallDeps } from "../installer/windows/uninstall.ts";
import type { EvidenceItem } from "../installer/windows/verify-removal.ts";
import type { HostSnapshot, Registration } from "../installer/windows/verify.ts";

export type Places = Readonly<{
  root: string;
  t3Home: string;
  hostVersion: string;
  architecture: Architecture;
  cli: (args: readonly string[]) => string | undefined;
  stopRuns: boolean;
}>;
type Visit = (key: string, path: string, link: boolean) => void;

export const workflowName = "orchestra-full-team";
export const interfaceMarker = "orchestra-interface.json";
const workflowFile = workflowName + ".ts";
const generated = ["build", "interface"];
const unsettled = new Set(["running", "waiting", "paused"]);
const marker = /^const orchestra = (\{.*\});$/m;

export function digest(text: string) {
  return "sha256:" + createHash("sha256").update(text, "latin1").digest("hex");
}

function read(path: string) {
  return readFileSync(path, "latin1");
}

function inside(places: Places, path: string) {
  const parts = path.split("/");
  if (parts[0] !== orchestraRoot || parts.length < 2 || parts.includes(".."))
    throw new Error("Refusing a path outside the Orchestra folder: " + path);
  return join(places.root, ...parts.slice(1));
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

function shimPath(places: Places) {
  return join(places.t3Home, "workflows", workflowFile);
}

function registrations(places: Places): Registration[] {
  const path = shimPath(places);
  if (!existsSync(path)) return [];
  const found = marker.exec(readFileSync(path, "utf8"));
  if (!found) return [];
  const { registrationId, version } = JSON.parse(found[1]) as Registration;
  return [{ registrationId, version, active: true }];
}

function snapshot(places: Places): HostSnapshot {
  const files: Record<string, string> = {};
  const add: Visit = (key, path, link) => {
    if (!link) files[key] = digest(read(path));
  };
  walk(places.root, orchestraRoot, add, generated);
  walk(join(places.t3Home, "workflows"), "T3/workflows", add, [workflowFile]);
  const settings = join(places.t3Home, "userdata", "settings.json");
  if (existsSync(settings)) add("T3/settings.json", settings, false);
  const disk = statfsSync(dirname(places.root));
  return {
    desktop: places.hostVersion,
    server: places.hostVersion,
    architecture: places.architecture,
    freeBytes: Number(disk.bavail) * Number(disk.bsize),
    files,
    preferences: {},
    updateChannel: "",
    sessions: [],
    registrations: registrations(places),
  };
}

export function shim(places: Places, registrationId: string, version: string) {
  const lib = join(places.root, "versions", version, "lib");
  const url = (...parts: string[]) => JSON.stringify(pathToFileURL(join(lib, ...parts)).href);
  return [
    "import { defineFullTeam } from " + url("adapters", "t3", "full-team.js") + ";",
    "import { requestReader } from " + url("adapters", "t3", "requests.js") + ";",
    "import { resolveCommit } from " + url("adapters", "git", "head.js") + ";",
    "import team from " + url("full-team.json") + ' with { type: "json" };',
    "",
    "const orchestra = " + JSON.stringify({ registrationId, version }) + ";",
    "const requests = " + JSON.stringify(join(places.root, "data", "requests")) + ";",
    "",
    "const host = { read: requestReader(requests), commit: resolveCommit };",
    "defineFullTeam({ T3, Effect, Schema, Option }, team, host);",
    "",
  ].join("\n");
}

function register(places: Places, registrationId: string, version: string) {
  const path = shimPath(places);
  if (existsSync(path) && !marker.test(readFileSync(path, "utf8")))
    throw new Error(path + " exists and was not written by Orchestra");
  mkdirSync(dirname(path), { recursive: true });
  mkdirSync(join(places.root, "data", "requests"), { recursive: true });
  const draft = join(places.root, "data", "installer", workflowFile + ".new");
  writeFileSync(draft, shim(places, registrationId, version), "utf8");
  renameSync(draft, path);
}

function selfTest(places: Places, stagedRoot: string) {
  try {
    const lib = join(inside(places, stagedRoot), "lib");
    const team = JSON.parse(readFileSync(join(lib, "full-team.json"), "utf8"));
    const workflow = readFileSync(join(lib, "adapters", "t3", "full-team.js"), "utf8");
    return team.entry === "interview" && team.steps.length === 9 && workflow.includes(workflowName);
  } catch {
    return false;
  }
}

function installerFolder(places: Places) {
  const folder = join(places.root, "data", "installer");
  mkdirSync(join(folder, "manifests"), { recursive: true });
  return folder;
}

function journal(places: Places, entry: object) {
  const line = JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n";
  appendFileSync(join(installerFolder(places), "journal.jsonl"), line, "utf8");
}

export function installDeps(places: Places): InstallDeps {
  return {
    host: async () => snapshot(places),
    write: async (path, text) => {
      const target = inside(places, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, text, "latin1");
    },
    remove: async (path) => rmSync(inside(places, path), { force: true }),
    register: async (registrationId, version) => register(places, registrationId, version),
    activate: async () => undefined,
    selfTest: async (_manifest, stagedRoot) => selfTest(places, stagedRoot),
    remember: async (manifest) => {
      const path = join(installerFolder(places), "manifests", manifest.version + ".json");
      writeFileSync(path, JSON.stringify(manifest, null, 2), "utf8");
    },
    record: async (registrationId, step) => journal(places, { registrationId, step }),
    hash: digest,
  };
}

function workers(places: Places): Worker[] {
  const listed = places.cli(["workflow", "list", "--json", "--limit", "500"]);
  if (listed === undefined) return [];
  try {
    const runs = JSON.parse(listed) as { runId: string; workflow: string; status: string }[];
    return runs
      .filter((run) => run.workflow === workflowName && unsettled.has(run.status))
      .map((run) => ({ workerId: run.runId, owned: true, state: "running" }));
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
  const target = inside(places, path);
  const stat = lstatSync(target, { throwIfNoEntry: false });
  if (!stat) return "missing";
  if (stat.isSymbolicLink()) return "redirected";
  if (digest(read(target)) !== expected) return "changed";
  unlinkSync(target);
  return "removed";
}

function unregister(places: Places, registrationId: string, version: string) {
  const [mine] = registrations(places);
  const path = shimPath(places);
  if (!existsSync(path)) return "removed";
  if (mine?.registrationId !== registrationId || mine.version !== version) return "changed";
  unlinkSync(path);
  return "removed";
}

function requests(places: Places): EvidenceItem[] {
  const items: EvidenceItem[] = [];
  walk(join(places.root, "data", "requests"), "requests", (key, path, link) => {
    if (!link) items.push({ evidenceId: key, digest: digest(read(path)) });
  });
  return items;
}

function removeRequests(places: Places, items: readonly EvidenceItem[]) {
  const current = new Map(requests(places).map((item) => [item.evidenceId, item.digest]));
  const removable = items.filter((item) => current.get(item.evidenceId) === item.digest);
  for (const item of removable) unlinkSync(join(places.root, "data", item.evidenceId));
  return removable.map((item) => item.evidenceId);
}

function lock(places: Places, holder: string) {
  const lease = holder + ":" + randomUUID();
  try {
    writeFileSync(join(installerFolder(places), "lock"), lease, { flag: "wx" });
    return lease;
  } catch {
    return undefined;
  }
}

function unlock(places: Places, lease: string) {
  const path = join(installerFolder(places), "lock");
  if (existsSync(path) && readFileSync(path, "utf8") === lease) unlinkSync(path);
}

function manifests(places: Places) {
  const folder = join(installerFolder(places), "manifests");
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")));
}

export function uninstallDeps(places: Places): UninstallDeps {
  return {
    lock: async (holder) => lock(places, holder),
    unlock: async (lease) => unlock(places, lease),
    workers: async () => workers(places),
    stop: async (workerId) => {
      if (places.stopRuns) places.cli(["workflow", "cancel", workerId]);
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

export function removeGenerated(places: Places) {
  const removed: string[] = [];
  const builds = join(places.root, "interface");
  const mine = existsSync(builds)
    ? readdirSync(builds).filter((name) => existsSync(join(builds, name, interfaceMarker)))
    : [];
  for (const path of [join(places.root, "build"), ...mine.map((name) => join(builds, name))]) {
    if (!existsSync(path)) continue;
    rmSync(path, { recursive: true, force: true });
    removed.push(path);
  }
  return removed;
}

function prune(folder: string) {
  if (!existsSync(folder) || !lstatSync(folder).isDirectory()) return;
  for (const name of readdirSync(folder)) prune(join(folder, name));
  if (!readdirSync(folder).length) rmdirSync(folder);
}

export function tidy(places: Places, removeData: boolean) {
  const folder = join(places.root, "data", "installer");
  rmSync(join(folder, "manifests"), { recursive: true, force: true });
  if (removeData) rmSync(folder, { recursive: true, force: true });
  prune(places.root);
}
