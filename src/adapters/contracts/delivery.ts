import { z } from "zod";
import type { Delivery } from "../../domain/correlation.ts";
import { canonical } from "../../domain/canonical.ts";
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
