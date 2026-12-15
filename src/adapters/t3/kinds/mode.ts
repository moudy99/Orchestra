import type { Permission } from "../../../domain/revision.ts";

export const readOnlyModes: Readonly<Record<string, string>> = {};

export function readOnlyMode(provider: string): string | undefined {
  return Object.hasOwn(readOnlyModes, provider) ? readOnlyModes[provider] : undefined;
}

export function agentMode(permission: Permission, provider: string, threadMode?: string) {
  if (permission !== "read-only") return threadMode;
  return readOnlyMode(provider) ?? threadMode ?? "approval-required";
}
