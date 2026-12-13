// Only schema-owned path segments are safe to show. Never echo an unknown key or input value.
export function reportError(path: readonly PropertyKey[]) {
  let field = "";
  for (const segment of path) {
    if (typeof segment === "number") field += "[" + segment + "]";
    if (typeof segment === "string") field += (field ? "." : "") + segment;
  }
  return { ok: false, code: "invalid-report", path: field || "$" } as const;
}
