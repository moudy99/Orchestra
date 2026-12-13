import { z } from "zod";
import type { Delivery } from "../../domain/correlation.ts";
import { decodeReport } from "./reports.ts";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const envelope = z.strictObject({
  protocol: z.literal(1),
  type: z.literal("result"),
  sourceId: id,
  eventId: id,
  externalRef: id,
  payload: z.unknown(),
});

export function decodeDelivery(
  input: unknown,
  hash: (bytes: string) => string,
): Delivery | undefined {
  const parsed = envelope.safeParse(input);
  if (!parsed.success) return undefined;
  const { sourceId, eventId, externalRef, payload } = parsed.data;
  const digest = hash(canonical(payload));
  const result = decodeReport(payload);
  const report = result.ok ? result : ({ ok: false, path: result.path } as const);
  return { sourceId, eventId, externalRef, digest, report };
}

function canonical(value: unknown): string {
  if (typeof value === "number") return Object.is(value, -0) ? "-0" : String(value);
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.keys(value)
        .sort()
        .map(
          (key) => JSON.stringify(key) + ":" + canonical((value as Record<string, unknown>)[key]),
        )
        .join(",") +
      "}"
    );
  return JSON.stringify(value) ?? "null";
}
