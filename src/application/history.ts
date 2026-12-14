import { canonical } from "../domain/canonical.ts";
import type { RunStatus } from "../domain/restart.ts";
import type { Run } from "./start.ts";

export type RunSummary = Readonly<{
  projectId: string;
  runId: string;
  workflowId: string;
  revision: number;
  teamName: string;
  initiator: string;
  startedAt: number;
  updatedAt: number;
  durationMs: number | null;
  status: RunStatus;
  head: string;
  roles: readonly string[];
  cost: number | "unknown";
}>;
export type SummaryVersion = Readonly<{ sequence: number; summary: RunSummary }>;
export type HistoryQuery = Readonly<{
  from?: number;
  to?: number;
  workflowId?: string;
  status?: RunStatus;
  text?: string;
}>;
export type HistoryContext = Readonly<{ projectId: string; actorId: string }>;
export type HistoryDeps = Readonly<{
  authorized: (ctx: HistoryContext) => Promise<boolean>;
  versions: (projectId: string) => Promise<readonly SummaryVersion[]>;
  run: (projectId: string, runId: string) => Promise<Run | undefined>;
  hash: (text: string) => string;
}>;
export type HistoryPage = Readonly<{
  projectId: string;
  filterDigest: string;
  snapshotSequence: number;
  items: readonly RunSummary[];
  nextCursor: string | null;
}>;
export type Listed =
  | Readonly<{ ok: true; page: HistoryPage }>
  | Readonly<{ ok: false; reason: "unavailable" | "invalid-cursor" }>;
type Cursor = Readonly<{
  projectId: string;
  filterDigest: string;
  snapshotSequence: number;
  lastUpdated: number;
  runId: string;
}>;

const maxPage = 100;

function decodeCursor(text: string): Cursor | undefined {
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object") return undefined;
    const c = value as Record<string, unknown>;
    const strings = [c.projectId, c.filterDigest, c.runId].every((v) => typeof v === "string");
    const numbers = [c.snapshotSequence, c.lastUpdated].every(Number.isSafeInteger);
    return strings && numbers && Object.keys(c).length === 5 ? (c as Cursor) : undefined;
  } catch {
    return undefined;
  }
}

function filterDigest(deps: HistoryDeps, query: HistoryQuery) {
  const { from, to, workflowId, status, text } = query;
  return deps.hash(canonical({ from, to, workflowId, status, text: text?.trim().toLowerCase() }));
}

function matches(summary: RunSummary, query: HistoryQuery) {
  const text = query.text?.trim().toLowerCase() ?? "";
  return (
    (query.from === undefined || summary.startedAt >= query.from) &&
    (query.to === undefined || summary.startedAt <= query.to) &&
    (query.workflowId === undefined || summary.workflowId === query.workflowId) &&
    (query.status === undefined || summary.status === query.status) &&
    (text === "" || [summary.teamName, summary.runId].some((v) => v.toLowerCase().includes(text)))
  );
}

function before(a: Pick<Cursor, "lastUpdated" | "runId">, b: RunSummary) {
  return b.updatedAt < a.lastUpdated || (b.updatedAt === a.lastUpdated && b.runId > a.runId);
}

function snapshot(projectId: string, versions: readonly SummaryVersion[], sequence: number) {
  const latest = new Map<string, SummaryVersion>();
  for (const version of versions) {
    const { summary } = version;
    if (summary.projectId !== projectId || version.sequence > sequence) continue;
    const known = latest.get(summary.runId);
    if (!known || known.sequence < version.sequence) latest.set(summary.runId, version);
  }
  return [...latest.values()]
    .map((v) => v.summary)
    .sort((a, b) => b.updatedAt - a.updatedAt || (a.runId < b.runId ? -1 : 1));
}

export async function listHistory(
  deps: HistoryDeps,
  ctx: HistoryContext,
  query: HistoryQuery,
  options: Readonly<{ cursor?: string; limit?: number }> = {},
): Promise<Listed> {
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" };
  const digest = filterDigest(deps, query);
  const cursor = options.cursor === undefined ? undefined : decodeCursor(options.cursor);
  if (options.cursor !== undefined && cursor?.projectId !== ctx.projectId)
    return { ok: false, reason: "invalid-cursor" };
  if (cursor && cursor.filterDigest !== digest) return { ok: false, reason: "invalid-cursor" };
  const versions = await deps.versions(ctx.projectId);
  const current = Math.max(0, ...versions.map((v) => v.sequence));
  const sequence = cursor?.snapshotSequence ?? current;
  if (sequence > current) return { ok: false, reason: "invalid-cursor" };
  const limit = Math.min(Math.max(1, Math.trunc(options.limit ?? 20)), maxPage);
  const listed = snapshot(ctx.projectId, versions, sequence).filter(
    (s) => matches(s, query) && (!cursor || before(cursor, s)),
  );
  const items = listed.slice(0, limit).map((s) => structuredClone(s));
  const last = items.at(-1);
  const next: Cursor | undefined =
    last && listed.length > limit
      ? {
          projectId: ctx.projectId,
          filterDigest: digest,
          snapshotSequence: sequence,
          lastUpdated: last.updatedAt,
          runId: last.runId,
        }
      : undefined;
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" };
  const page = { projectId: ctx.projectId, filterDigest: digest, snapshotSequence: sequence };
  return { ok: true, page: { ...page, items, nextCursor: next ? JSON.stringify(next) : null } };
}

export async function openRun(deps: HistoryDeps, ctx: HistoryContext, runId: string) {
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" } as const;
  const run = await deps.run(ctx.projectId, runId);
  if (!run || run.projectId !== ctx.projectId) return { ok: false, reason: "not-found" } as const;
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" } as const;
  const { workflowId, revision, snapshotDigest, head } = run;
  const snapshotCopy = structuredClone(run.snapshot);
  return {
    ok: true,
    run: { runId, workflowId, revision, snapshotDigest, head, snapshot: snapshotCopy },
  } as const;
}
