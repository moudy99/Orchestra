import { z } from "zod";
import type { Diagnostic, WorkflowDocument } from "../../domain/revision.ts";

const key = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const assetId = z.string().regex(/^[a-z][a-z0-9-]{0,63}(\/[a-z0-9-]{1,64}){0,4}$/);
const counter = z.string().regex(/^[a-z][A-Za-z0-9-]{0,63}$/);
const text = z.string().trim().min(1).max(4096);
const count = z.int().positive().max(100_000);
const coordinate = z.number().min(-1e6).max(1e6);
const model = z.strictObject({ primary: key, fallbacks: z.array(key).max(16) });
const role = z.strictObject({
  id: key,
  name: text,
  prompt: assetId,
  skills: z.array(assetId).max(32),
  inputs: text,
  output: text,
  artifact: z.string().regex(/^[a-z][a-z0-9-]*\.md$/),
  permission: z.enum(["read-only", "isolated-test", "edit-and-commit"]),
  model,
});
const assignment = z.strictObject({
  id: key,
  role: key,
  model: model.optional(),
  inputs: z.array(z.strictObject({ from: key, report: key })).max(32),
});
const node = z.strictObject({
  id: key,
  label: text,
  kind: key,
  assignments: z.array(assignment).max(32),
  edges: z.array(z.strictObject({ outcome: key, to: key, repeat: counter.optional() })).max(32),
});
const schema = z.strictObject({
  schemaVersion: z.literal(2),
  entry: key,
  limits: z.strictObject({
    reviewFixes: count,
    bugFixes: count,
    totalFixes: count,
    fixesPerIssue: count,
    maxSteps: count,
    runMinutes: count,
    stepMinutes: count,
  }),
  budgets: z.record(key, count).refine((budgets) => !Object.hasOwn(budgets, "approval")),
  modelSlots: z.record(key, z.strictObject({ provider: text, model: text }).nullable()),
  assets: z
    .array(
      z.strictObject({
        id: assetId,
        path: z.string().max(512),
        text: z.string().trim().min(1).max(65_536),
      }),
    )
    .max(512),
  roles: z.array(role).max(64),
  nodes: z.array(node).max(128),
  layout: z.record(key, z.strictObject({ x: coordinate, y: coordinate })),
});

export type Decoded =
  | Readonly<{ ok: true; document: WorkflowDocument }>
  | Readonly<{ ok: false; diagnostics: readonly Diagnostic[] }>;

function pointer(path: readonly PropertyKey[]) {
  let at = "";
  let shape: z.core.$ZodType = schema;
  for (const segment of path) {
    if (shape instanceof z.ZodOptional || shape instanceof z.ZodNullable) shape = shape.unwrap();
    if (shape instanceof z.ZodArray && typeof segment === "number") shape = shape.element;
    else if (
      shape instanceof z.ZodObject &&
      typeof segment === "string" &&
      Object.hasOwn(shape.shape, segment)
    )
      shape = shape.shape[segment];
    else break;
    at += "/" + String(segment);
  }
  return at;
}

const safeSegment = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/;

function pathIssues(document: WorkflowDocument): Diagnostic[] {
  const seen = new Map<string, string>();
  return document.assets.flatMap((asset, i) => {
    const at = "/assets/" + i + "/path";
    const parts = asset.path.split("/");
    if (!parts.every((part) => safeSegment.test(part) && part !== ".." && part !== "."))
      return [
        {
          code: "unsafe-path",
          path: at,
          message: "Asset paths must stay inside the workflow folder",
        },
      ];
    const folded = asset.path.toLowerCase();
    if (seen.has(folded) && seen.get(folded) !== asset.path)
      return [
        { code: "ambiguous-path", path: at, message: "Asset paths differ only by letter case" },
      ];
    seen.set(folded, asset.path);
    return [];
  });
}

export function decodeWorkflow(input: unknown): Decoded {
  const version =
    input && typeof input === "object"
      ? (input as { schemaVersion?: unknown }).schemaVersion
      : undefined;
  if (version !== 2)
    return {
      ok: false,
      diagnostics: [
        {
          code: "unsupported-schema",
          path: "/schemaVersion",
          message: "Only workflow schema 2 is supported",
        },
      ],
    };
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      diagnostics: parsed.error.issues.map((issue) => ({
        code: "invalid-field",
        path: pointer(issue.path),
        message: "Invalid or unsupported field",
      })),
    };
  const diagnostics = pathIssues(parsed.data);
  return diagnostics.length ? { ok: false, diagnostics } : { ok: true, document: parsed.data };
}
