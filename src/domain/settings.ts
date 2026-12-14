import type { Destination } from "./binding.ts";
import type { Permission } from "./revision.ts";

export type Provider = Destination & Readonly<{ grantRef: string }>;
export type Catalog = Readonly<{ teams: readonly string[]; providers: readonly Provider[] }>;
export type SettingsChoice = Readonly<{
  defaultTeamId: string | null;
  roleBindings: Readonly<Record<string, readonly Destination[]>>;
  grantRefs: readonly string[];
  ceilings: Readonly<Record<string, Permission>>;
  budgets: Readonly<Record<string, number>>;
}>;
export type ProjectSettings = SettingsChoice & Readonly<{ projectId: string; revision: number }>;
export type SettingsIssue = Readonly<{ code: string; path: string }>;

const grantRef = /^grant:[A-Za-z0-9_-]{1,64}$/;
const permissions = new Set<string>(["read-only", "isolated-test", "edit-and-commit"]);

export function emptySettings(projectId: string): ProjectSettings {
  return {
    projectId,
    revision: 0,
    defaultTeamId: null,
    roleBindings: {},
    grantRefs: [],
    ceilings: {},
    budgets: {},
  };
}

export function providerOf(catalog: Catalog, destination: Destination) {
  return catalog.providers.find(
    (p) => p.instanceId === destination.instanceId && p.model === destination.model,
  );
}

function bindingIssues(choice: SettingsChoice, catalog: Catalog): SettingsIssue[] {
  return Object.entries(choice.roleBindings).flatMap(([role, order]) =>
    order.flatMap((destination, i): SettingsIssue[] => {
      const path = "/roleBindings/" + role + "/" + i;
      const provider = providerOf(catalog, destination);
      if (!provider) return [{ code: "unknown-provider", path }];
      return choice.grantRefs.includes(provider.grantRef) ? [] : [{ code: "not-granted", path }];
    }),
  );
}

export function checkSettings(choice: SettingsChoice, catalog: Catalog): SettingsIssue[] {
  const issues: SettingsIssue[] = [];
  if (choice.defaultTeamId !== null && !catalog.teams.includes(choice.defaultTeamId))
    issues.push({ code: "unknown-team", path: "/defaultTeamId" });
  choice.grantRefs.forEach((ref, i) => {
    if (!grantRef.test(ref)) issues.push({ code: "invalid-grant-ref", path: "/grantRefs/" + i });
  });
  for (const [role, ceiling] of Object.entries(choice.ceilings))
    if (!permissions.has(ceiling))
      issues.push({ code: "invalid-ceiling", path: "/ceilings/" + role });
  for (const [name, value] of Object.entries(choice.budgets))
    if (!Number.isSafeInteger(value) || value <= 0)
      issues.push({ code: "invalid-budget", path: "/budgets/" + name });
  return [...issues, ...bindingIssues(choice, catalog)];
}

export function usable(settings: ProjectSettings, catalog: Catalog, destination: Destination) {
  const provider = providerOf(catalog, destination);
  if (!provider) return "provider-missing";
  return settings.grantRefs.includes(provider.grantRef) ? "usable" : "revoked";
}

export function effectiveBindings(settings: ProjectSettings, catalog: Catalog) {
  return Object.fromEntries(
    Object.entries(settings.roleBindings).map(([role, order]) => {
      const chosen = order.find((d) => usable(settings, catalog, d) === "usable");
      return [role, chosen ? { instanceId: chosen.instanceId, model: chosen.model } : null];
    }),
  );
}
