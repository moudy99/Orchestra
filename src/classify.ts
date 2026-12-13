import { createHash } from "node:crypto";
import { decodeDelivery } from "./adapters/contracts/delivery.ts";
import { classifyResult } from "./application/classify-result.ts";
import type { Classification, ClassifyTransaction } from "./application/classify-result.ts";

export function sha256(bytes: string): string {
  return "sha256:" + createHash("sha256").update(bytes).digest("hex");
}

export function classifyDelivery(
  tx: ClassifyTransaction,
  projectId: string,
  input: unknown,
): Classification | { status: "invalid-delivery" } {
  const delivery = decodeDelivery(input, sha256);
  if (!delivery) return { status: "invalid-delivery" };
  return classifyResult(tx, projectId, delivery);
}
