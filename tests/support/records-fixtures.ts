import { Buffer } from "node:buffer";
import { sha256 } from "../../src/adapters/artifacts/store.ts";
import type { Bundle, ExportDeps } from "../../src/application/export-run.ts";
import type {
  RemovalDeps,
  RemovalIntent,
  RemovalProgress,
} from "../../src/application/remove-history.ts";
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
  const summary = {
    runId: "R",
    workflowId: "wf-1",
    teamName: "Checkout team",
    status: "completed",
    initiator: "alice@example.com",
    prompt: "secret instructions",
  };
  const targets = new Map<string, Bundle | string>();
  let authorized = true;
  let publishes = 0;
  const deps: ExportDeps = {
    authorized: async (ctx) => authorized && ctx.projectId === "P" && ctx.actorId === "owner",
    source: async (projectId, runId) =>
      projectId === "P" && runId === "R" ? structuredClone({ runId, summary, items }) : undefined,
    publish: async (targetRef, bundle) => {
      publishes++;
      const existing = targets.get(targetRef);
      if (existing === undefined) {
        targets.set(targetRef, structuredClone(bundle));
        return "created";
      }
      return typeof existing !== "string" &&
        existing.manifest.manifestDigest === bundle.manifest.manifestDigest
        ? "identical"
        : "occupied";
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
  const journals = new Map<string, { intent: RemovalIntent; progress: RemovalProgress }>();
  const unlinked: string[] = [];
  let crashAfter: number | undefined;
  const deps: RemovalDeps = {
    authorized: async (ctx) => ctx.projectId === "P" && ctx.actorId === "owner",
    inventory: async (): Promise<Inventory> => structuredClone({ runs, records }),
    journal: {
      read: async (_p, digest) => structuredClone(journals.get(digest)?.progress),
      begin: async (intent) =>
        void journals.set(intent.confirmationDigest, {
          intent: structuredClone(intent),
          progress: { done: [], retained: [] },
        }),
      settle: async (_p, digest, id, retained) => {
        const entry = journals.get(digest);
        if (!entry) throw new Error("No journal");
        entry.progress = {
          done: [...entry.progress.done, id],
          retained: retained ? [...entry.progress.retained, retained] : entry.progress.retained,
        };
      },
    },
    tombstone: async (_p, ids) => {
      for (const run of runs) if (ids.includes(run.runId)) Object.assign(run, { removed: true });
    },
    unlink: async (_p, id) => {
      if (crashAfter !== undefined && unlinked.length >= crashAfter) {
        crashAfter = undefined;
        throw new Error("interrupted");
      }
      const index = records.findIndex((r) => r.artifactId === id);
      if (index < 0) return "missing";
      records.splice(index, 1);
      unlinked.push(id);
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
  };
}

export const payload: Payload = {
  signature: "valid",
  files: {
    "Orchestra/app/orchestra.js": "export const ready = true;\n",
    "Orchestra/manifest.json": '{"protocol":1}\n',
  },
};

export function manifest(overrides: Partial<PackageManifest> = {}): PackageManifest {
  const payloadDigests = Object.fromEntries(
    Object.entries(payload.files).map(([path, text]) => [path, sha256(text)]),
  );
  return {
    protocol: 1,
    version: "1.0.0",
    architecture: "x64",
    registrationId: "orchestra.composer-action",
    ownedPaths: Object.keys(payload.files),
    payloadDigests,
    hostPairs: [{ desktop: "0.9.4", server: "0.9.4" }],
    ...overrides,
  };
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
  const deps: InstallDeps = {
    host: async () => structuredClone(state),
    write: async (path, text) => void (state.files = { ...state.files, [path]: sha256(text) }),
    remove: async (path) => {
      state.files = Object.fromEntries(Object.entries(state.files).filter(([p]) => p !== path));
    },
    register: async (registrationId, version) => {
      state.registrations = [...state.registrations, { registrationId, version, active: false }];
    },
    activate: async (registrationId) => {
      if (failActivation) {
        failActivation = false;
        throw new Error("interrupted");
      }
      state.registrations = state.registrations.map((r) =>
        r.registrationId === registrationId ? { ...r, active: true } : r,
      );
    },
    selfTest: async () => true,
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
    state: () => structuredClone(state),
  };
}
