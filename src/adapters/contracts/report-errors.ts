import { z } from "zod";

// Follow only fields declared by the schema. Never format an input key or value.
export function reportError(schema: z.core.$ZodType, path: readonly PropertyKey[]) {
  let field = "";
  for (const segment of path) {
    if (schema instanceof z.ZodNullable) schema = schema.unwrap();
    if (schema instanceof z.ZodArray && typeof segment === "number") {
      if (!Number.isSafeInteger(segment) || segment < 0) break;
      field += "[" + segment + "]";
      schema = schema.element;
      continue;
    }
    if (typeof segment !== "string" || !(schema instanceof z.ZodObject)) break;
    if (!Object.hasOwn(schema.shape, segment)) break;
    field += (field ? "." : "") + segment;
    schema = schema.shape[segment];
  }
  return { ok: false, code: "invalid-report", path: field || "$" } as const;
}
