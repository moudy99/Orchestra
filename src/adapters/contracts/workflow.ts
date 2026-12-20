import { z } from "zod";
import type { Diagnostic, WorkflowDocument } from "../../domain/revision.ts";

const key = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const assetId = z.string().regex(/^[a-z][a-z0-9-]{0,63}(\/[a-z0-9-]{1,64}){0,4}$/);
const counter = z.string().regex(/^[a-z][A-Za-z0-9-]{0,63}$/);
const text = z.string().trim().min(1).max(4096);
const count = z.int().positive().max(100_000);
const coordinate = z.number().min(-1e6).max(1e6);
const permission = z.enum(["read-only", "isolated-test", "edit-and-commit"]);
const model = z.strictObject({ primary: key, fallbacks: z.array(key).max(16) });
const option = z.strictObject({ id: key, value: z.union([z.string().max(256), z.boolean()]) });
const binding = z
  .strictObject({
    instanceId: text,
    model: text,
    options: z.array(option).max(16).optional(),
  })
  .nullable();
const role = z.strictObject({
  id: key,
  name: text,
  prompt: assetId,
  skills: z.array(assetId).max(32),
  inputs: text,
  output: text,
  artifact: z.string().regex(/^[a-z][a-z0-9-]*\.md$/),
  permission,
  model,
});
const assignment = z.strictObject({
  id: key,
  role: key,
  model: model.optional(),
  inputs: z.array(z.strictObject({ from: key, report: key })).max(32),
});
const settings = z.strictObject({
  fixAbove: z.int().min(0).max(10).optional(),
  confirm: z.boolean().optional(),
});
const node = z.strictObject({
  id: key,
  label: text,
  kind: key,
  assignments: z.array(assignment).max(32),
  edges: z.array(z.strictObject({ outcome: key, to: key, repeat: counter.optional() })).max(32),
  settings: settings.optional(),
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
  policy: z
    .strictObject({ approval: z.enum(["always", "follow-thread"]) })
    .default({ approval: "always" }),
  modelSlots: z.record(key, binding),
  assets: z
    .array(
      z.strictObject({
        id: assetId,
        path: z.string().max(512),
        text: z
          .string()
          .max(65_536)
          .refine((text) => text.trim().length > 0),
        requires: permission.optional(),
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

const namedKeys = new Set(["grants", "permissions", "tools", "credentials", "secrets"]);

function pointer(root: z.core.$ZodType, path: readonly PropertyKey[]) {
  let at = "";
  let shape = root;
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

export function fieldDiagnostics(root: z.core.$ZodType, error: z.ZodError): Diagnostic[] {
  return error.issues.map((issue) => {
    const at = pointer(root, issue.path);
    const extra =
      issue.code === "unrecognized_keys" ? issue.keys.find((k) => namedKeys.has(k)) : undefined;
    return {
      code: "invalid-field",
      path: extra && at.split("/").length === issue.path.length + 1 ? at + "/" + extra : at,
      message: "Invalid or unsupported field",
    };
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
      diagnostics: fieldDiagnostics(schema, parsed.error),
    };
  return { ok: true, document: parsed.data };
}
