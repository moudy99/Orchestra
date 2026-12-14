import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import type {
  OwnedJournal,
  JournalEvent,
  RunState,
  TransitionReceipt,
} from "../../application/ports/journal.ts";

export class JournalRefused extends Error {}

export type Migration = (db: DatabaseSync) => void;
export const migrations: readonly Migration[] = [
  (db) =>
    db.exec(`
      CREATE TABLE run (
        project_id TEXT NOT NULL, run_id TEXT NOT NULL, owner TEXT NOT NULL,
        version INTEGER NOT NULL CHECK(version >= 0), sequence INTEGER NOT NULL CHECK(sequence >= 0),
        state TEXT NOT NULL CHECK(json_valid(state)), PRIMARY KEY(project_id, run_id)) STRICT;
      CREATE TABLE event (
        project_id TEXT NOT NULL, run_id TEXT NOT NULL, sequence INTEGER NOT NULL CHECK(sequence > 0),
        event TEXT NOT NULL CHECK(json_valid(event)), PRIMARY KEY(project_id, run_id, sequence),
        FOREIGN KEY(project_id, run_id) REFERENCES run(project_id, run_id)) STRICT;
      CREATE TABLE receipt (
        project_id TEXT NOT NULL, actor_id TEXT NOT NULL, request_key TEXT NOT NULL,
        run_id TEXT NOT NULL, receipt TEXT NOT NULL CHECK(json_valid(receipt)),
        PRIMARY KEY(project_id, actor_id, request_key),
        FOREIGN KEY(project_id, run_id) REFERENCES run(project_id, run_id)) STRICT;`),
];

const intent = z.strictObject({ id: z.string(), kind: z.string() });
const change = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("started"), cursor: z.string() }),
  z.strictObject({ type: z.literal("asked"), question: z.string() }),
  z.strictObject({ type: z.literal("answered") }),
  z.strictObject({ type: z.literal("advanced"), to: z.string(), intents: z.array(intent) }),
  z.strictObject({ type: z.literal("counted"), counter: z.string() }),
  z.strictObject({ type: z.literal("settled"), intentId: z.string() }),
]);
const count = z.int().nonnegative();
export const eventSchema = z.strictObject({
  runId: z.string(),
  sequence: count,
  from: z.string(),
  change,
});
const stateSchema = z.strictObject({
  runId: z.string(),
  projectId: z.string(),
  version: count,
  sequence: count,
  cursor: z.string(),
  counters: z.record(z.string(), count),
  question: z.string().nullable(),
  pending: z.array(intent),
});
const receiptSchema = z.strictObject({
  projectId: z.string(),
  actorId: z.string(),
  requestKey: z.string(),
  digest: z.string(),
  runId: z.string(),
  version: count,
  sequence: count,
});

function decode<T>(schema: z.ZodType<T>, text: unknown): T {
  let value: unknown;
  try {
    value = typeof text === "string" ? JSON.parse(text) : undefined;
  } catch {
    value = undefined;
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new JournalRefused("Journal record is invalid");
  return parsed.data;
}

function version(db: DatabaseSync): number {
  return Number(db.prepare("PRAGMA user_version").get()?.user_version);
}

function checkVersion(path: string, steps: readonly Migration[]) {
  if (!existsSync(path)) return;
  const probe = new DatabaseSync(path, { readOnly: true });
  try {
    if (version(probe) > steps.length) throw new JournalRefused("Unsupported journal schema");
  } finally {
    probe.close();
  }
}

function transact<T>(db: DatabaseSync, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function migrate(db: DatabaseSync, steps: readonly Migration[]) {
  try {
    transact(db, () => {
      const found = version(db);
      if (found > steps.length) throw new JournalRefused("Unsupported journal schema");
      for (const step of steps.slice(found)) step(db);
      db.exec("PRAGMA user_version = " + String(steps.length));
    });
  } catch (error) {
    if (error instanceof JournalRefused) throw error;
    throw new JournalRefused("Journal migration failed", { cause: error });
  }
}

function duplicateReceipt(error: unknown): boolean {
  const { errcode, message } = error as { errcode?: number; message?: string };
  return errcode === 1555 && message?.includes("receipt.") === true;
}

const runRow = (db: DatabaseSync, projectId: string, runId: string) =>
  db
    .prepare("SELECT owner, version, sequence, state FROM run WHERE project_id = ? AND run_id = ?")
    .get(projectId, runId);

type Write = Readonly<{
  next: RunState;
  events: readonly JournalEvent[];
  receipt: TransitionReceipt;
}>;

function write(db: DatabaseSync, owner: string, expected: number, change: Write) {
  const { next, events, receipt } = change;
  const { projectId, runId } = next;
  const row = runRow(db, projectId, runId);
  if (row && row.owner !== owner) throw new JournalRefused("Run belongs to another owner");
  if (Number(row?.version ?? 0) !== expected) return "version-conflict" as const;
  db.prepare(
    `INSERT INTO run (project_id, run_id, owner, version, sequence, state) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT DO UPDATE SET version = excluded.version, sequence = excluded.sequence, state = excluded.state`,
  ).run(projectId, runId, owner, next.version, next.sequence, JSON.stringify(next));
  const event = db.prepare("INSERT INTO event VALUES (?, ?, ?, ?)");
  for (const e of events) event.run(projectId, runId, e.sequence, JSON.stringify(e));
  db.prepare("INSERT INTO receipt VALUES (?, ?, ?, ?, ?)").run(
    projectId,
    receipt.actorId,
    receipt.requestKey,
    runId,
    JSON.stringify(receipt),
  );
  return "committed" as const;
}

export function openJournal(path: string, owner: string, steps = migrations) {
  checkVersion(path, steps);
  const db = new DatabaseSync(path, { timeout: 5000 });
  try {
    migrate(db, steps);
  } catch (error) {
    db.close();
    throw error;
  }
  const journal: OwnedJournal = {
    read: async (projectId, runId) => {
      const row = runRow(db, projectId, runId);
      if (!row) return undefined;
      const state = decode(stateSchema, row.state);
      const matches =
        state.projectId === projectId &&
        state.runId === runId &&
        state.version === Number(row.version) &&
        state.sequence === Number(row.sequence);
      if (!matches) throw new JournalRefused("Journal record is invalid");
      return state;
    },
    owner: async (projectId, runId) => {
      const value = runRow(db, projectId, runId)?.owner;
      return typeof value === "string" ? value : undefined;
    },
    events: async (projectId, runId) =>
      db
        .prepare("SELECT event FROM event WHERE project_id = ? AND run_id = ? ORDER BY sequence")
        .all(projectId, runId)
        .map((row) => decode(eventSchema, row.event)),
    receipt: async (projectId, actorId, requestKey) => {
      const row = db
        .prepare(
          "SELECT receipt FROM receipt WHERE project_id = ? AND actor_id = ? AND request_key = ?",
        )
        .get(projectId, actorId, requestKey);
      return row && decode(receiptSchema, row.receipt);
    },
    commit: async (expected, next, events, receipt) => {
      const scoped =
        receipt.projectId === next.projectId &&
        receipt.runId === next.runId &&
        receipt.version === next.version &&
        receipt.sequence === next.sequence &&
        events.every((e) => e.runId === next.runId);
      if (!scoped) throw new Error("events and receipt must belong to the committed run");
      try {
        return transact(db, () => write(db, owner, expected, { next, events, receipt }));
      } catch (error) {
        if (duplicateReceipt(error)) return "version-conflict";
        throw error;
      }
    },
  };
  return {
    journal,
    close: () => db.close(),
  };
}
