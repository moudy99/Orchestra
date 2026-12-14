import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { install, type InstallDeps } from "../../installer/windows/install.ts";
import type { PackageManifest } from "../../installer/windows/manifest.ts";
import type { LifecycleDeps, Worker } from "../../installer/windows/preflight.ts";
import type { ReopenDeps } from "../../installer/windows/repair.ts";
import type { Uninstall, UninstallDeps } from "../../installer/windows/uninstall.ts";
import type { EvidenceItem } from "../../installer/windows/verify-removal.ts";
import type {
  DataPort,
  MigrationReceipt,
  Upgrade,
  UpgradeDeps,
} from "../../installer/windows/upgrade.ts";
import type { HostSnapshot, Payload } from "../../installer/windows/verify.ts";
import { manifestFor } from "./records-fixtures.ts";

export const registrationId = "orchestra.composer-action";
export const reportPath = "Orchestra/data/reports/run-1.md";
export const chatPath = "T3/history/chat-1.json";
export const dirtyPath = "Repo/src/wip.ts";

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export function payloadFor(version: string): Payload {
  return {
    signature: "valid",
    files: {
      "Orchestra/app/orchestra.js": "export const version = " + JSON.stringify(version) + ";\n",
      "Orchestra/app/action.json": JSON.stringify({ label: "Orchestra" }) + "\n",
    },
  };
}

export function release(version: string, pairs = [{ desktop: "0.9.4", server: "0.9.4" }]) {
  const payload = payloadFor(version);
  const manifest: PackageManifest = { ...manifestFor(payload, version), hostPairs: pairs };
  return { manifest, payload };
}

function hostState(): Mutable<HostSnapshot> {
  return {
    desktop: "0.9.4",
    server: "0.9.4",
    architecture: "x64",
    freeBytes: 1_000_000,
    files: {
      "T3/app.asar": sha256("t3 binary"),
      [chatPath]: sha256("hello from an earlier chat"),
      [dirtyPath]: sha256("uncommitted work"),
      [reportPath]: sha256("# Report\nPlan approved"),
      "Orchestra/data/reports/run-2.md": sha256("# Report\nTests passed"),
    },
    preferences: { theme: "dark", frontend: "bundled" },
    updateChannel: "stable",
    sessions: ["session-1"],
    registrations: [],
  };
}

type Hook = (() => void) | null;

function dataStore(host: Mutable<HostSnapshot>, effects: string[]) {
  let schema = 1;
  const crash = { at: null as number | null, after: false };
  let beforeRestore: Hook = null;
  const backups = new Map<string, { schema: number; files: Record<string, string> }>();
  const receipts = new Map<number, MigrationReceipt>();
  const dataFiles = () =>
    Object.fromEntries(
      Object.entries(host.files)
        .filter(([path]) => path.startsWith("Orchestra/data/"))
        .sort(([a], [b]) => (a < b ? -1 : 1)),
    );
  const digestOf = (s: number, files: Record<string, string>) =>
    sha256(JSON.stringify({ schema: s, files }));
  const current = () => digestOf(schema, dataFiles());
  const reportsOf = (files: Record<string, string>) =>
    Object.entries(files)
      .filter(([path]) => path.startsWith("Orchestra/data/reports/"))
      .map(([reportId, digest]) => ({ reportId, digest }));
  const data: DataPort = {
    schemaVersion: async () => schema,
    digest: async () => current(),
    reports: async () => reportsOf(dataFiles()),
    backup: async () => {
      const backupRef = "backup-" + (backups.size + 1);
      const files = dataFiles();
      backups.set(backupRef, { schema, files });
      effects.push("backup");
      return { backupRef, schemaVersion: schema, digest: current(), reports: reportsOf(files) };
    },
    openBackup: async (ref) => {
      const copy = backups.get(ref);
      return copy && { schemaVersion: copy.schema, digest: digestOf(copy.schema, copy.files) };
    },
    restore: async (ref, expected) => {
      beforeRestore?.();
      beforeRestore = null;
      const copy = backups.get(ref);
      if (!copy) throw new Error("missing backup");
      if (current() !== expected) return "changed";
      const outside = Object.entries(host.files).filter(([p]) => !p.startsWith("Orchestra/data/"));
      host.files = { ...Object.fromEntries(outside), ...copy.files };
      schema = copy.schema;
      effects.push("restore");
      return "restored";
    },
    migrate: async ({ from, to }) => {
      effects.push("migrate:" + from + "->" + to);
      const failing = crash.at === to;
      if (failing && !crash.after) {
        crash.at = null;
        throw new Error("migration interrupted");
      }
      const before = current();
      host.files = { ...host.files, "Orchestra/data/schema": sha256(String(to)) };
      schema = to;
      const receipt = { schemaVersion: to, before, digest: current() };
      receipts.set(to, receipt);
      if (failing) {
        crash.at = null;
        throw new Error("crashed after migration committed");
      }
      return receipt;
    },
    receipt: async (to) => receipts.get(to),
  };
  return {
    data,
    interruptMigrationTo: (to: number, after = false) => Object.assign(crash, { at: to, after }),
    beforeRestore: (hook: () => void) => void (beforeRestore = hook),
  };
}

function lifecycle(effects: string[]) {
  const workers: Worker[] = [
    { workerId: "orchestra-worker", owned: true, state: "running" },
    { workerId: "t3-indexer", owned: false, state: "running" },
  ];
  let held: string | null = null;
  let leases = 0;
  let stubborn = false;
  let onStop: Hook = null;
  const deps: LifecycleDeps = {
    lock: async () => {
      if (held !== null) return undefined;
      held = "lease-" + ++leases;
      return held;
    },
    unlock: async (lease) => void (held === lease && (held = null)),
    workers: async () => structuredClone(workers),
    stop: async (workerId) => {
      effects.push("stop:" + workerId);
      onStop?.();
      onStop = null;
      const worker = workers.findIndex((w) => w.workerId === workerId);
      if (!stubborn) workers[worker] = { ...workers[worker], state: "idle" };
    },
  };
  return {
    deps,
    workers,
    holdLock: () => void (held = "someone-else"),
    stubborn: () => void (stubborn = true),
    onStop: (hook: () => void) => void (onStop = hook),
  };
}

const reportsRoot = "Orchestra/data/reports/";

export function lifecycleFixture() {
  const host = hostState();
  const effects: string[] = [];
  const journalWrites: Upgrade[] = [];
  const uninstalls: Uninstall[] = [];
  const links: string[] = [];
  const installed = new Map<string, PackageManifest>();
  const store = dataStore(host, effects);
  const life = lifecycle(effects);
  const hooks: Record<"afterActivate" | "beforeUnregister" | "beforeEvidenceRemoval", Hook> = {
    afterActivate: null,
    beforeUnregister: null,
    beforeEvidenceRemoval: null,
  };
  const fire = (name: keyof typeof hooks) => {
    const hook = hooks[name];
    hooks[name] = null;
    hook?.();
  };
  const files = (changes: Record<string, string | undefined>) => {
    const kept = Object.entries(host.files).filter(([path]) => !Object.hasOwn(changes, path));
    const added = Object.entries(changes).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    );
    host.files = Object.fromEntries([...kept, ...added]);
  };
  const linkedPath = (path: string) =>
    links.some((link) => path === link || path.startsWith(link + "/"));
  const evidenceItems = (): EvidenceItem[] =>
    Object.entries(host.files)
      .filter(([path]) => path.startsWith(reportsRoot))
      .map(([evidenceId, digest]) => ({ evidenceId, digest }));
  const installDeps: InstallDeps = {
    host: async () => structuredClone(host),
    write: async (path, text) => {
      effects.push("write:" + path);
      files({ [path]: sha256(text) });
    },
    remove: async (path) => {
      effects.push("remove:" + path);
      files({ [path]: undefined });
    },
    register: async (id, version) => {
      effects.push("register:" + version);
      const known = host.registrations.some((r) => r.registrationId === id);
      host.registrations = known
        ? host.registrations.map((r) => (r.registrationId === id ? { ...r, version } : r))
        : [...host.registrations, { registrationId: id, version, active: false }];
      fire("afterActivate");
    },
    activate: async (id) => {
      effects.push("activate");
      host.registrations = host.registrations.map((r) =>
        r.registrationId === id ? { ...r, active: true } : r,
      );
    },
    selfTest: async () => true,
    remember: async (manifest) => void installed.set(manifest.version, structuredClone(manifest)),
    record: async () => undefined,
    hash: sha256,
  };
  const manifests = {
    read: async (version: string) => structuredClone(installed.get(version)),
    list: async () => structuredClone([...installed.values()]),
  };
  const upgradeDeps: UpgradeDeps = {
    ...installDeps,
    ...life.deps,
    data: store.data,
    manifests,
    journal: {
      read: async () => structuredClone(journalWrites.at(-1)),
      write: async (record) => void journalWrites.push(structuredClone(record)),
    },
  };
  const uninstallDeps: UninstallDeps = {
    ...life.deps,
    host: installDeps.host,
    links: async () => [...links],
    manifests,
    removeOwned: async (path, digest) => {
      if (linkedPath(path)) return "redirected";
      if (!Object.hasOwn(host.files, path)) return "missing";
      if (host.files[path] !== digest) return "changed";
      effects.push("remove:" + path);
      files({ [path]: undefined });
      return "removed";
    },
    unregister: async (id, version) => {
      fire("beforeUnregister");
      const found = host.registrations.find((r) => r.registrationId === id);
      if (found && found.version !== version) return "changed";
      effects.push("unregister:" + id);
      host.registrations = host.registrations.filter((r) => r.registrationId !== id);
      return "removed";
    },
    evidence: async () => ({ scope: "project-P", items: evidenceItems() }),
    removeEvidence: async (items) => {
      fire("beforeEvidenceRemoval");
      effects.push("remove-evidence");
      const removable = items.filter((item) => host.files[item.evidenceId] === item.digest);
      files(Object.fromEntries(removable.map((item) => [item.evidenceId, undefined])));
      return removable.map((item) => item.evidenceId);
    },
    record: async (record) => void uninstalls.push(structuredClone(record)),
    hash: sha256,
  };
  const reopenDeps: ReopenDeps = {
    host: installDeps.host,
    journal: upgradeDeps.journal,
    data: store.data,
    manifests,
    hash: sha256,
  };
  return {
    installDeps,
    upgradeDeps,
    uninstallDeps,
    reopenDeps,
    effects,
    journalWrites,
    uninstalls,
    links,
    workers: life.workers,
    holdLock: life.holdLock,
    stubbornWorkers: life.stubborn,
    onStop: life.onStop,
    interruptMigrationTo: store.interruptMigrationTo,
    beforeRestore: store.beforeRestore,
    hook: (name: keyof typeof hooks, hook: () => void) => void (hooks[name] = hook),
    afterActivate: (hook: () => void) => void (hooks.afterActivate = hook),
    write: (path: string, text: string) => files({ [path]: sha256(text) }),
    drop: (path: string) => files({ [path]: undefined }),
    replaceRegistration: (version: string) =>
      void (host.registrations = host.registrations.map((r) =>
        r.registrationId === registrationId ? { ...r, version } : r,
      )),
    updateHost: (desktop: string, server: string) => {
      host.desktop = desktop;
      host.server = server;
    },
    state: () => structuredClone(host) as HostSnapshot,
    snapshot: () => JSON.stringify(host),
    async installRelease(version: string, pairs?: { desktop: string; server: string }[]) {
      const { manifest, payload } = release(version, pairs);
      const result = await install(installDeps, manifest, payload);
      if (!result.ok) throw new Error("fixture install failed: " + result.report.reasons.join(","));
      effects.length = 0;
      return manifest;
    },
  };
}
