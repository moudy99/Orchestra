import { z } from "zod";
import type { Destination, Model } from "../../domain/binding.ts";

const id = z.string().regex(/^[\w./:-]{1,128}$/);
const inventory = z.array(
  z.strictObject({
    instanceId: id,
    model: id,
    system: z.boolean(),
    isolated: z.boolean(),
    tools: z.array(id),
    options: z.record(id, z.array(id)),
  }),
);

export function resolveModel(
  input: unknown,
  slot: Destination | undefined,
  options: Record<string, string>,
): Model | undefined {
  const result = inventory.safeParse(input);
  if (!result.success || !slot) return;
  const matches = result.data.filter(
    (m) => m.instanceId === slot.instanceId && m.model === slot.model,
  );
  if (matches.length !== 1) return;
  const [model] = matches;
  for (const [key, value] of Object.entries(options)) {
    if (!Object.hasOwn(model.options, key) || !model.options[key].includes(value)) return;
  }
  return { ...model, options: Object.freeze({ ...options }) };
}
