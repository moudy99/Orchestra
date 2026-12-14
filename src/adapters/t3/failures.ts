import { z } from "zod";
import type { DispatchOutcome } from "../../application/ports/dispatch.ts";

const signal = z.strictObject({
  code: z.enum(["quota", "rate-limit", "permission", "cancelled", "incompatible", "unknown"]),
  effect: z.enum(["none", "unknown"]),
});

// Only the trusted provider transport supplies these signals, never a report or message.
export function providerFailure(input: unknown): DispatchOutcome {
  const parsed = signal.safeParse(input);
  if (!parsed.success || parsed.data.effect !== "none") return { kind: "uncertain" };
  return { kind: "refused", failure: parsed.data.code };
}
