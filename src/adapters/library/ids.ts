import { randomUUID } from "node:crypto";

export function newWorkflowId() {
  return "orch-" + randomUUID();
}
