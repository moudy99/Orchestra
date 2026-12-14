import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { install, type InstallDeps } from "../../installer/windows/install.ts";
import type { PackageManifest } from "../../installer/windows/manifest.ts";
import type { LifecycleDeps, Worker } from "../../installer/windows/preflight.ts";
import type { ReopenDeps } from "../../installer/windows/repair.ts";
import type { Uninstall, UninstallDeps } from "../../installer/windows/uninstall.ts";
import type { DataPort, Upgrade, UpgradeDeps } from "../../installer/windows/upgrade.ts";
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

function dataStore(host: Mutable<HostSnapshot>, effects: string[]) {
  let schema = 1;
  let failAt: number | null = null;
  const backups = new Map<string, { schema: number; files: Record<string, string> }>();
  const dataFiles = () =>
    Object.fromEntries(
      Object.entries(host.files)
        .filter(([path]) => path.startsWith("Orchestra/data/"))
        .sort(([a], [b]) => (a < b ? -1 : 1)),
    );
  const digestOf = (s: number, files: Record<string, string>) =>
    sha256(JSON.stringify({ schema: s, files }));
  const data: DataPort = {
    schemaVersion: async () => schema,
    digest: async () => digestOf(schema, dataFiles()),
    reports: async () =>
      Object.entries(dataFiles())
        .filter(([path]) => path.startsWith("Orchestra/data/reports/"))
        .map(([reportId, digest]) => ({ reportId, digest })),
    backup: async () => {
      const ref = "backup-" + (backups.size + 1);
      backups.set(ref, { schema, files: dataFiles() });
      effects.push("backup");
      return ref;
    },
    openBackup: async (ref) => {
      const copy = backups.get(ref);
      return copy && { schemaVersion: copy.schema, digest: digestOf(copy.schema, copy.files) };
    },
    restore: async (ref) => {
      const copy = backups.get(ref);
      if (!copy) throw new Error("missing backup");
      const outside = Object.entries(host.files).filter(([p]) => !p.startsWith("Orchestra/data/"));
      host.files = { ...Object.fromEntries(outside), ...copy.files };
      schema = copy.schema;
      effects.push("restore");
    },
    migrate: async ({ from, to }) => {
      effects.push("migrate:" + from + "->" + to);
      if (failAt === to) {
        failAt = null;
        throw new Error("migration interrupted");
      }
      host.files = { ...host.files, "Orchestra/data/schema": sha256(String(to)) };
      schema = to;
    },
  };
  return { data, interruptMigrationTo: (to: number) => void (failAt = to) };
}

function lifecycle(effects: string[]) {
  const workers: Worker[] = [
    { workerId: "orchestra-worker", owned: true, state: "running" },
    { workerId: "t3-indexer", owned: false, state: "running" },
  ];
  let holder: string | null = null;
  let stubborn = false;
  const deps: LifecycleDeps = {
    lock: async (who) => {
      if (holder !== null && holder !== who) return false;
      holder = who;
      return true;
    },
    unlock: async (who) => void (holder === who && (holder = null)),
    workers: async () => structuredClone(workers),
    stop: async (workerId) => {
      effects.push("stop:" + workerId);
      const worker = workers.findIndex((w) => w.workerId === workerId);
      if (!stubborn) workers[worker] = { ...workers[worker], state: "idle" };
    },
  };
  return {
    deps,
    workers,
    holdLock: (who: string) => void (holder = who),
    stubborn: () => void (stubborn = true),
  };
}

export function lifecycleFixture() {
  const host = hostState();
  const effects: string[] = [];
  const journalWrites: Upgrade[] = [];
  const uninstalls: Uninstall[] = [];
  const links: string[] = [];
  const installed = new Map<string, PackageManifest>();
  const store = dataStore(host, effects);
  const life = lifecycle(effects);
  let afterActivate: (() => void) | null = null;
  const files = (changes: Record<string, string | undefined>) => {
    const kept = Object.entries(host.files).filter(([path]) => !Object.hasOwn(changes, path));
    const added = Object.entries(changes).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    );
    host.files = Object.fromEntries([...kept, ...added]);
  };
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
      afterActivate?.();
      afterActivate = null;
    },
    activate: async (id) => {
      effects.push("activate");
      host.registrations = host.registrations.map((r) =>
        r.registrationId === id ? { ...r, active: true } : r,
      );
    },
    selfTest: async () => true,
    record: async () => undefined,
    hash: sha256,
  };
  const upgradeDeps: UpgradeDeps = {
    ...installDeps,
    ...life.deps,
    data: store.data,
    journal: {
      read: async () => structuredClone(journalWrites.at(-1)),
      write: async (record) => void journalWrites.push(structuredClone(record)),
    },
  };
  const uninstallDeps: UninstallDeps = {
    ...life.deps,
    host: installDeps.host,
    links: async () => [...links],
    removeOwned: async (path, digest) => {
      if (!Object.hasOwn(host.files, path)) return "missing";
      if (host.files[path] !== digest) return "changed";
      effects.push("remove:" + path);
      files({ [path]: undefined });
      return "removed";
    },
    unregister: async (id) => {
      effects.push("unregister:" + id);
      host.registrations = host.registrations.filter((r) => r.registrationId !== id);
    },
    removeEvidence: async (paths) => {
      effects.push("remove-evidence");
      files(Object.fromEntries(paths.map((p) => [p, undefined])));
      return "removed";
    },
    record: async (record) => void uninstalls.push(structuredClone(record)),
    hash: sha256,
  };
  const reopenDeps: ReopenDeps = {
    host: installDeps.host,
    journal: upgradeDeps.journal,
    data: store.data,
    manifest: async (version) => installed.get(version),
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
    interruptMigrationTo: store.interruptMigrationTo,
    afterActivate: (hook: () => void) => void (afterActivate = hook),
    write: (path: string, text: string) => files({ [path]: sha256(text) }),
    updateHost: (desktop: string, server: string) => {
      host.desktop = desktop;
      host.server = server;
    },
    state: () => structuredClone(host) as HostSnapshot,
    snapshot: () => JSON.stringify(host),
    async installRelease(version: string, pairs?: { desktop: string; server: string }[]) {
      const { manifest, payload } = release(version, pairs);
      installed.set(version, manifest);
      const result = await install(installDeps, manifest, payload);
      if (!result.ok) throw new Error("fixture install failed: " + result.report.reasons.join(","));
      effects.length = 0;
      return manifest;
    },
    known: (manifest: PackageManifest) => void installed.set(manifest.version, manifest),
  };
}
