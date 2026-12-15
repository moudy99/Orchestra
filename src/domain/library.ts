export type LibraryEntry = Readonly<{
  workflowId: string;
  name: string;
  normalizedName: string;
  currentRevision: number;
  archived: boolean;
  builtIn: boolean;
  updatedAt: string;
}>;
export type LibraryAction = "publish" | "bind-starter-models" | "rename" | "archive" | "restore";
export type NameRefusal = Readonly<{
  ok: false;
  reason: "blank-name" | "name-taken";
  conflictWith?: string;
}>;
export type ClaimedName = Readonly<{ ok: true; name: string; normalizedName: string }>;

export function normalizeName(name: string): string {
  return name.normalize("NFKC").trim().toLowerCase().toUpperCase().toLowerCase().normalize("NFKC");
}

export function claimName(
  entries: readonly LibraryEntry[],
  name: string,
  self?: string,
): ClaimedName | NameRefusal {
  const normalizedName = normalizeName(name);
  if (!normalizedName) return { ok: false, reason: "blank-name" };
  const holder = entries.find(
    (entry) =>
      !entry.archived && entry.workflowId !== self && entry.normalizedName === normalizedName,
  );
  if (holder) return { ok: false, reason: "name-taken", conflictWith: holder.workflowId };
  return { ok: true, name: name.normalize("NFKC").trim(), normalizedName };
}

export function refuseLifecycle(entry: LibraryEntry, action: LibraryAction) {
  if (entry.builtIn && action !== "bind-starter-models") return "starter-protected" as const;
  if (action === "restore") return entry.archived ? undefined : ("not-archived" as const);
  return entry.archived ? ("archived" as const) : undefined;
}
