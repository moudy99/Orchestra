import { Buffer } from "node:buffer";
import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { manifestFile, type Bundle, type ExportDeps } from "../../src/application/export-run.ts";
import type { RemovalDeps, RemovalProgress } from "../../src/application/remove-history.ts";
import type { ExportItem } from "../../src/domain/export-policy.ts";
import type { Inventory, OwnedRecord, RunRecord } from "../../src/domain/retention.ts";
import type { InstallDeps, InstallStep } from "../../installer/windows/install.ts";
import type { PackageManifest } from "../../installer/windows/manifest.ts";
import type { HostSnapshot, Payload } from "../../installer/windows/verify.ts";

export const token = "sk-test-" + "A1b2C3d4E5f6G7h8J9k0";

function item(id: string, kind: string, text: string): ExportItem {
  return { id, kind, digest: sha256(text), text };
}

export function exportFixture() {
  const items = [
    item("plan", "plan", "# Plan\nEdit C:\\Users\\alice\\repo\\src\\pay.ts with " + token),
    item("review", "review", "# Review\nPrivate reviewer notes"),
    item("spec-doc", "attachment", "Spec from /home/alice/specs/pay.md"),
  ];
  let summary: Record<string, unknown> = {
    runId: "R",
    workflowId: "wf-1",
    teamName: "Checkout team",
    status: "completed",
    initiator: "alice@example.com",
    prompt: "secret instructions",
  };
  const targets = new Map<string, Bundle["files"] | string>();
  let authorized = true;
  let publishes = 0;
  const deps: ExportDeps = {
    authorized: async (ctx) => authorized && ctx.projectId === "P" && ctx.actorId === "owner",
    source: async (projectId, runId) =>
      projectId === "P" && runId === "R" ? structuredClone({ runId, summary, items }) : undefined,
    publish: async (targetRef, bundle) => {
      publishes++;
      if (targets.has(targetRef)) return "occupied";
      targets.set(targetRef, [...structuredClone(bundle.files), manifestFile(bundle)]);
      return "created";
    },
    inspect: async (targetRef) => {
      const found = targets.get(targetRef);
      return typeof found === "string" ? [{ path: "file", text: found }] : structuredClone(found);
    },
    hash: sha256,
    byteLength: (text) => Buffer.byteLength(text, "utf8"),
  };
  return {
    deps,
    targets,
    publishes: () => publishes,
    revoke: () => void (authorized = false),
    edit: (id: string, text: string, keepDigest = false) => {
      const index = items.findIndex((i) => i.id === id);
      const digest = keepDigest ? items[index].digest : sha256(text);
      items[index] = { ...items[index], text, digest };
    },
    sentinel: (targetRef: string, text: string) => void targets.set(targetRef, text),
    summary: (extra: Record<string, unknown>) => void (summary = { ...summary, ...extra }),
    corrupt: (targetRef: string, path: string, text: string) => {
      const files = targets.get(targetRef);
      if (typeof files !== "string" && files)
        targets.set(
          targetRef,
          files.map((f) => (f.path === path ? { path, text } : f)),
        );
    },
  };
}

export function removalFixture() {
  const runs: RunRecord[] = [
    { runId: "old", version: 3, active: false, removed: false },
    { runId: "live", version: 7, active: true, removed: false },
    { runId: "other", version: 1, active: false, removed: false },
  ];
  const records: OwnedRecord[] = [
    { artifactId: "old/plan", ownerRunId: "old", consumers: ["old"], location: "owned" },
    { artifactId: "old/shared", ownerRunId: "old", consumers: ["old", "live"], location: "owned" },
    { artifactId: "old/test", ownerRunId: "old", consumers: ["old"], location: "owned" },
    { artifactId: "old/worktree", ownerRunId: "old", consumers: ["old"], location: "outside" },
  ];
  const journals = new Map<string, RemovalProgress>();
  const removedBy = new Map<string, string>();
  const unlinked: string[] = [];
  let crashAfter: number | undefined;
  let crashAfterUnlink = false;
  let beforeTombstone: (() => void) | undefined;
  const deps: RemovalDeps = {
    authorized: async (ctx) => ctx.projectId === "P" && ctx.actorId === "owner",
    inventory: async (): Promise<Inventory> => structuredClone({ runs, records }),
    journal: {
      read: async (_p, digest) => structuredClone(journals.get(digest)),
      write: async (_p, digest, progress) => void journals.set(digest, structuredClone(progress)),
    },
    tombstone: async (_p, digest, expected) => {
      const hook = beforeTombstone;
      beforeTombstone = undefined;
      hook?.();
      const ids = Object.keys(expected);
      const chosen = runs.filter((r) => ids.includes(r.runId));
      const ours = (r: RunRecord) => r.removed && removedBy.get(r.runId) === digest;
      const fits = (r: RunRecord) =>
        ours(r) || (!r.removed && !r.active && r.version === expected[r.runId]);
      if (chosen.length !== ids.length || !chosen.every(fits)) return "conflict";
      for (const run of chosen) {
        Object.assign(run, { removed: true });
        removedBy.set(run.runId, digest);
      }
      return "tombstoned";
    },
    unlink: async (_p, id, keep) => {
      if (crashAfter !== undefined && unlinked.length >= crashAfter) {
        crashAfter = undefined;
        throw new Error("interrupted");
      }
      const index = records.findIndex((r) => r.artifactId === id);
      if (index < 0) return "missing";
      const retained = keep(structuredClone({ runs, records }));
      if (retained) return retained;
      records.splice(index, 1);
      unlinked.push(id);
      if (crashAfterUnlink) {
        crashAfterUnlink = false;
        throw new Error("interrupted after unlink");
      }
      return "removed";
    },
    hash: sha256,
  };
  const find = (id: string) => records.find((r) => r.artifactId === id);
  return {
    deps,
    unlinked,
    records: () => records.map((r) => r.artifactId),
    runs: () => structuredClone(runs),
    activate: (runId: string) =>
      void Object.assign(runs.find((r) => r.runId === runId) ?? {}, { active: true }),
    redirect: (id: string) => void Object.assign(find(id) ?? {}, { location: "redirected" }),
    share: (id: string, runId: string) => {
      const record = find(id);
      if (record) Object.assign(record, { consumers: [...record.consumers, runId] });
    },
    crashAfter: (count: number) => void (crashAfter = count),
    crashAfterUnlink: () => void (crashAfterUnlink = true),
    beforeTombstone: (work: () => void) => void (beforeTombstone = work),
    bump: (runId: string) => {
      const run = runs.find((r) => r.runId === runId);
      if (run) Object.assign(run, { version: run.version + 1 });
    },
    journal: (digest: string) => structuredClone(journals.get(digest)),
  };
}

export const payload: Payload = {
  signature: "valid",
  files: {
    "Orchestra/app/orchestra.js": "export const ready = true;\n",
    "Orchestra/manifest.json": '{"protocol":1}\n',
  },
};

export function manifestFor(files: Payload, version = "1.0.0"): PackageManifest {
  const payloadDigests = Object.fromEntries(
    Object.entries(files.files).map(([path, text]) => [path, sha256(text)]),
  );
  return {
    protocol: 1,
    version,
    architecture: "x64",
    registrationId: "orchestra.composer-action",
    ownedPaths: Object.keys(files.files),
    payloadDigests,
    hostPairs: [{ desktop: "0.9.4", server: "0.9.4" }],
  };
}

export function manifest(overrides: Partial<PackageManifest> = {}): PackageManifest {
  return { ...manifestFor(payload), ...overrides };
}

export function hostFixture() {
  const state: { -readonly [K in keyof HostSnapshot]: HostSnapshot[K] } = {
    desktop: "0.9.4",
    server: "0.9.4",
    architecture: "x64",
    freeBytes: 1_000_000,
    files: {
      "T3/app.asar": sha256("t3 binary"),
      "T3/history/chat-1.json": sha256("hello from an earlier chat"),
    },
    preferences: { theme: "dark", frontend: "bundled" },
    updateChannel: "stable",
    sessions: ["session-1"],
    registrations: [],
  };
  const steps: InstallStep[] = [];
  let failActivation = false;
  let ignoreActivation = false;
  let selfTestPasses = true;
  const deps: InstallDeps = {
    host: async () => structuredClone(state),
    write: async (path, text) => void (state.files = { ...state.files, [path]: sha256(text) }),
    remove: async (path) => {
      state.files = Object.fromEntries(Object.entries(state.files).filter(([p]) => p !== path));
    },
    register: async (registrationId, version) => {
      const known = state.registrations.some((r) => r.registrationId === registrationId);
      state.registrations = known
        ? state.registrations.map((r) =>
            r.registrationId === registrationId ? { ...r, version } : r,
          )
        : [...state.registrations, { registrationId, version, active: false }];
    },
    activate: async (registrationId) => {
      if (failActivation) {
        failActivation = false;
        throw new Error("interrupted");
      }
      if (ignoreActivation) return;
      state.registrations = state.registrations.map((r) =>
        r.registrationId === registrationId ? { ...r, active: true } : r,
      );
    },
    selfTest: async () => selfTestPasses,
    remember: async () => undefined,
    record: async (_id, step) => void steps.push(step),
    hash: sha256,
  };
  return {
    deps,
    steps,
    snapshot: () => JSON.stringify(state),
    actions: () => state.registrations.filter((r) => r.active).length,
    restartChat: () =>
      state.files["T3/history/chat-1.json"] === sha256("hello from an earlier chat"),
    interruptActivation: () => void (failActivation = true),
    ignoreActivation: () => void (ignoreActivation = true),
    failSelfTest: () => void (selfTestPasses = false),
    register: (registrationId: string, version: string, active: boolean) =>
      void (state.registrations = [...state.registrations, { registrationId, version, active }]),
    state: () => structuredClone(state),
  };
}
