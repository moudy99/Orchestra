import type { Destination } from "../domain/binding.ts";
import {
  checkSettings,
  effectiveBindings,
  emptySettings,
  usable,
  type Catalog,
  type ProjectSettings,
  type SettingsChoice,
  type SettingsIssue,
} from "../domain/settings.ts";
import { deepFreeze } from "./start.ts";

export type SettingsContext = Readonly<{ projectId: string; actorId: string }>;
export type SettingsStore = Readonly<{
  read: (projectId: string) => Promise<ProjectSettings | undefined>;
  replace: (projectId: string, expectedRevision: number, next: ProjectSettings) => Promise<boolean>;
}>;
export type SettingsDeps = Readonly<{
  store: SettingsStore;
  catalog: (projectId: string) => Promise<Catalog>;
}>;
export type SettingsResult =
  | Readonly<{ ok: true; settings: ProjectSettings }>
  | Readonly<{ ok: false; reason: "stale-revision"; current: number }>
  | Readonly<{ ok: false; reason: "invalid"; issues: readonly SettingsIssue[] }>;
export type RunSettings = Readonly<{
  projectId: string;
  settingsRevision: number;
  defaultTeamId: string | null;
  bindings: Readonly<Record<string, Destination | null>>;
  budgets: Readonly<Record<string, number>>;
  ceilings: ProjectSettings["ceilings"];
}>;
export type Disclosure =
  | Readonly<{ ok: true }>
  | Readonly<{
      ok: false;
      reason: "provider-missing" | "revoked" | "wrong-project";
      role: string;
      binding: Destination | null;
    }>;

export async function readSettings(deps: SettingsDeps, ctx: SettingsContext) {
  return (await deps.store.read(ctx.projectId)) ?? emptySettings(ctx.projectId);
}

export async function updateSettings(
  deps: SettingsDeps,
  ctx: SettingsContext,
  expectedRevision: number,
  choice: SettingsChoice,
): Promise<SettingsResult> {
  const copy = structuredClone(choice);
  const current = await readSettings(deps, ctx);
  if (current.revision !== expectedRevision)
    return { ok: false, reason: "stale-revision", current: current.revision };
  const issues = checkSettings(copy, await deps.catalog(ctx.projectId));
  if (issues.length) return { ok: false, reason: "invalid", issues };
  const next = { ...copy, projectId: ctx.projectId, revision: expectedRevision + 1 };
  if (!(await deps.store.replace(ctx.projectId, expectedRevision, next))) {
    const latest = await readSettings(deps, ctx);
    return { ok: false, reason: "stale-revision", current: latest.revision };
  }
  return { ok: true, settings: next };
}

export async function previewRun(deps: SettingsDeps, ctx: SettingsContext): Promise<RunSettings> {
  const settings = await readSettings(deps, ctx);
  const catalog = await deps.catalog(ctx.projectId);
  return deepFreeze(
    structuredClone({
      projectId: ctx.projectId,
      settingsRevision: settings.revision,
      defaultTeamId: settings.defaultTeamId,
      bindings: effectiveBindings(settings, catalog),
      budgets: settings.budgets,
      ceilings: settings.ceilings,
    }),
  );
}

export async function checkDisclosure(
  deps: SettingsDeps,
  ctx: SettingsContext,
  pinned: RunSettings,
  role: string,
): Promise<Disclosure> {
  const binding = pinned.bindings[role];
  if (!binding) return { ok: false, reason: "provider-missing", role, binding: null };
  if (pinned.projectId !== ctx.projectId)
    return { ok: false, reason: "wrong-project", role, binding };
  const state = usable(await readSettings(deps, ctx), await deps.catalog(ctx.projectId), binding);
  return state === "usable" ? { ok: true } : { ok: false, reason: state, role, binding };
}
