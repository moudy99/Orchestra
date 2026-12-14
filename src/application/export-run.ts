import {
  planExport,
  type ExportItem,
  type ExportPlan,
  type ExportSource,
  type ManifestEntry,
  type Omission,
} from "../domain/export-policy.ts";

export type ExportContext = Readonly<{ projectId: string; actorId: string }>;
export type ExportRequest = Readonly<{
  runId: string;
  selectedIds: readonly string[];
  targetRef: string;
}>;
export type Bundle = Readonly<{
  manifest: Readonly<{ runId: string; manifestDigest: string; entries: readonly ManifestEntry[] }>;
  files: ExportPlan["files"];
}>;
export type ExportDeps = Readonly<{
  authorized: (ctx: ExportContext) => Promise<boolean>;
  source: (projectId: string, runId: string) => Promise<ExportSource | undefined>;
  publish: (targetRef: string, bundle: Bundle) => Promise<"created" | "identical" | "occupied">;
  hash: (text: string) => string;
  byteLength: (text: string) => number;
}>;
export type ExportPreview = Readonly<{
  runId: string;
  selectedIds: readonly string[];
  sourceDigests: Readonly<Record<string, string>>;
  redactions: number;
  manifestDigest: string;
  targetRef: string;
  entries: readonly ManifestEntry[];
  omissions: readonly Omission[];
}>;
export type Previewed =
  | Readonly<{ ok: true; preview: ExportPreview }>
  | Readonly<{ ok: false; reason: "unavailable" | "not-found" | "invalid-selection" }>
  | Readonly<{ ok: false; reason: "invalid-target" }>
  | Readonly<{ ok: false; reason: "changed-source"; itemId: string }>;
export type Exported =
  | Readonly<{ ok: true; manifestDigest: string; replayed: boolean }>
  | Readonly<{ ok: false; reason: "preview-changed"; preview?: ExportPreview }>
  | Readonly<{ ok: false; reason: "destination-exists" }>
  | Exclude<Previewed, { ok: true } | { reason: "changed-source" }>
  | Readonly<{ ok: false; reason: "changed-source"; itemId: string }>;

const maxTargetRef = 200;

function validTarget(ref: string) {
  return (
    ref.length > 0 &&
    ref.length <= maxTargetRef &&
    ref.trim() === ref &&
    [...ref].every((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
  );
}

function unchanged(deps: ExportDeps, item: ExportItem) {
  return deps.hash(item.text) === item.digest;
}

async function plan(deps: ExportDeps, ctx: ExportContext, request: ExportRequest) {
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" } as const;
  if (!validTarget(request.targetRef)) return { ok: false, reason: "invalid-target" } as const;
  const source = await deps.source(ctx.projectId, request.runId);
  if (source?.runId !== request.runId) return { ok: false, reason: "not-found" } as const;
  const ids = new Set(source.items.map((i) => i.id));
  const selected = [...new Set(request.selectedIds)];
  if (selected.some((id) => !ids.has(id)))
    return { ok: false, reason: "invalid-selection" } as const;
  const changed = source.items.find((i) => selected.includes(i.id) && !unchanged(deps, i));
  if (changed) return { ok: false, reason: "changed-source", itemId: changed.id } as const;
  const result = planExport(source, selected, deps.hash, deps.byteLength);
  const sourceDigests = Object.fromEntries(
    source.items.filter((i) => selected.includes(i.id)).map((i) => [i.id, i.digest]),
  );
  const preview: ExportPreview = {
    runId: source.runId,
    selectedIds: selected,
    sourceDigests,
    redactions: result.redactions,
    manifestDigest: result.manifestDigest,
    targetRef: request.targetRef,
    entries: result.entries,
    omissions: result.omissions,
  };
  return { ok: true, preview, files: result.files } as const;
}

export async function previewExport(
  deps: ExportDeps,
  ctx: ExportContext,
  request: ExportRequest,
): Promise<Previewed> {
  const planned = await plan(deps, ctx, request);
  return planned.ok ? { ok: true, preview: planned.preview } : planned;
}

export async function confirmExport(
  deps: ExportDeps,
  ctx: ExportContext,
  approved: ExportPreview,
): Promise<Exported> {
  const { runId, selectedIds, targetRef } = approved;
  const planned = await plan(deps, ctx, { runId, selectedIds, targetRef });
  if (!planned.ok) return planned;
  const { preview, files } = planned;
  const sameSources = Object.entries(approved.sourceDigests).every(
    ([id, digest]) => preview.sourceDigests[id] === digest,
  );
  if (preview.manifestDigest !== approved.manifestDigest || !sameSources)
    return { ok: false, reason: "preview-changed", preview };
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" };
  const manifest = { runId, manifestDigest: preview.manifestDigest, entries: preview.entries };
  const published = await deps.publish(targetRef, { manifest, files });
  if (published === "occupied") return { ok: false, reason: "destination-exists" };
  return { ok: true, manifestDigest: preview.manifestDigest, replayed: published === "identical" };
}
