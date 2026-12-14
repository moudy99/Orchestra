import { createHash } from "node:crypto";
import { z } from "zod";
import type { StartCommand } from "../../application/start.ts";
import { canonical } from "../../domain/canonical.ts";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const command = z.strictObject({
  protocol: z.literal(1),
  type: z.literal("start"),
  requestId: id,
  threadId: id,
  workflowId: id,
  revision: z.int().positive(),
  expectedHead: id,
  inputRefs: z.array(z.strictObject({ id, digest })).max(64),
});

export function decodeStart(
  input: unknown,
): Readonly<{ command: StartCommand; digest: string }> | undefined {
  const parsed = command.safeParse(input);
  if (!parsed.success) return undefined;
  const { protocol, type, ...fields } = parsed.data;
  const hash = createHash("sha256").update(canonical(parsed.data)).digest("hex");
  return { command: fields, digest: "sha256:" + hash };
}
