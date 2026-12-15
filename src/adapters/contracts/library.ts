import { z } from "zod";
import { compileWorkflow } from "../../application/compile-workflow.ts";
import type { LibraryIndex, QuarantinedRevision, RevisionKey } from "../../application/library.ts";
import type { LibraryEntry } from "../../domain/library.ts";
import type { Diagnostic } from "../../domain/revision.ts";
import { decodeWorkflow, fieldDiagnostics } from "./workflow.ts";

const key = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const text = z.string().trim().min(1).max(4096);
const name = z.string().trim().min(1).max(200);
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const counter = z.string().regex(/^[a-z][A-Za-z0-9-]{0,63}$/);

const entrySchema = z.strictObject({
  workflowId: key,
  name,
  normalizedName: z.string().max(200),
  currentRevision: z.int().positive(),
  archived: z.boolean(),
  builtIn: z.boolean(),
  updatedAt: z.iso.datetime(),
});
const revisionSchema = z.strictObject({
  workflowId: key,
  revision: z.int().positive(),
  parent: z.int().positive().nullable(),
  name,
  executionDigest: digest,
  document: z.unknown(),
});
export const libraryIndexSchema = z.strictObject({
  version: z.int().nonnegative(),
  entries: z.array(entrySchema).max(1000),
  revisions: z.array(revisionSchema).max(20_000),
});

const optionSchema = z.strictObject({ id: key, value: z.union([z.string(), z.boolean()]) });
const modelSchema = z
  .strictObject({
    instanceId: text,
    model: text,
    options: z.array(optionSchema).max(16).optional(),
  })
  .nullable();
const agentSchema = z.strictObject({
  role: key,
  name,
  permission: z.enum(["read-only", "isolated-test", "edit-and-commit"]),
  model: modelSchema,
  prompt: z.string().max(65_536),
  skills: z.array(z.string().max(256)).max(32),
});
const edgeSchema = z.strictObject({
  outcome: key,
  to: z.string().max(64),
  repeat: z.string().max(64).optional(),
  limit: z.int().positive().optional(),
});
const routeSchema = z.strictObject({
  node: key,
  label: name,
  kind: key,
  agents: z.array(key).max(32),
  settings: z.strictObject({ fixAbove: z.int().min(0).max(10).optional() }).optional(),
  edges: z.array(edgeSchema).max(32),
});
export const librarySnapshotSchema = z.strictObject({
  schema: z.literal(1),
  generatedAt: z.iso.datetime(),
  orchestrations: z.array(
    z.strictObject({
      id: key,
      name,
      revision: z.int().positive(),
      archived: z.boolean(),
      damaged: z.boolean(),
      starter: z.boolean(),
      updatedAt: z.iso.datetime(),
      approval: z.enum(["always", "follow-thread"]),
      agents: z.array(agentSchema).max(64),
      route: z.array(routeSchema).max(128),
      limits: z.record(counter, z.int()),
      budgets: z.record(counter, z.int()),
    }),
  ),
});

export type DecodedIndex =
  | Readonly<{ ok: true; index: LibraryIndex }>
  | Readonly<{ ok: false; diagnostics: readonly Diagnostic[] }>;

type Stored = QuarantinedRevision;

function parse(text: string) {
  try {
    return { value: JSON.parse(text) as unknown };
  } catch {
    return undefined;
  }
}

function fault(message: string): Diagnostic {
  return { code: "invalid-field", path: "", message };
}

type Rebuilt =
  | Readonly<{ ok: true; revision: LibraryIndex["revisions"][number]; broken: boolean }>
  | Readonly<{ ok: false }>;

/** A row is usable when it decodes, compiles, and recompiles to the digest stored with it. */
function rebuild(stored: Stored, hash: (value: string) => string): Rebuilt {
  const decoded = decodeWorkflow(stored.document);
  if (!decoded.ok) return { ok: false };
  const compiled = compileWorkflow(decoded.document, hash);
  if (!compiled.ok) return { ok: false };
  return {
    ok: true,
    broken: compiled.revision.executionDigest !== stored.executionDigest,
    revision: {
      workflowId: stored.workflowId,
      revision: stored.revision,
      parent: stored.parent,
      name: stored.name,
      executionDigest: stored.executionDigest,
      document: decoded.document,
      graph: compiled.graph,
    },
  };
}

type RebuiltIndex = Readonly<{
  revisions: LibraryIndex["revisions"];
  quarantined: QuarantinedRevision[];
  broken: RevisionKey[];
}>;

function rebuildAll(rows: readonly Stored[], hash: (value: string) => string): RebuiltIndex {
  const revisions: LibraryIndex["revisions"][number][] = [];
  const quarantined: QuarantinedRevision[] = [];
  const broken: RevisionKey[] = [];
  for (const stored of rows) {
    const found = rebuild(stored, hash);
    if (found.ok) revisions.push(found.revision);
    else quarantined.push(stored);
    if (!found.ok || found.broken)
      broken.push({ workflowId: stored.workflowId, revision: stored.revision });
  }
  return { revisions, quarantined, broken };
}

/** Only the current revision decides whether a workflow can run; an older broken one does not. */
function damagedEntries(entries: readonly LibraryEntry[], rebuilt: RebuiltIndex): string[] {
  const broken = new Set(rebuilt.broken.map((key) => key.workflowId + "@" + key.revision));
  const present = new Set(
    [...rebuilt.revisions, ...rebuilt.quarantined].map(
      (row) => row.workflowId + "@" + row.revision,
    ),
  );
  return entries
    .filter((entry) => {
      const key = entry.workflowId + "@" + entry.currentRevision;
      return broken.has(key) || !present.has(key);
    })
    .map((entry) => entry.workflowId)
    .sort();
}

export function decodeLibraryIndex(text: string, hash: (value: string) => string): DecodedIndex {
  const parsed = parse(text);
  if (!parsed) return { ok: false, diagnostics: [fault("The library is not JSON.")] };
  const result = libraryIndexSchema.safeParse(parsed.value);
  if (!result.success)
    return { ok: false, diagnostics: fieldDiagnostics(libraryIndexSchema, result.error) };
  const entries = result.data.entries as readonly LibraryEntry[];
  const rebuilt = rebuildAll(result.data.revisions as readonly Stored[], hash);
  return {
    ok: true,
    index: {
      version: result.data.version,
      entries,
      revisions: rebuilt.revisions,
      quarantined: rebuilt.quarantined,
      broken: rebuilt.broken,
      damaged: damagedEntries(entries, rebuilt),
    },
  };
}
