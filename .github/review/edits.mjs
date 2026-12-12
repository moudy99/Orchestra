export const fixPrefix = "Fix Orchestra review findings ";

export function repairLimitReached(commits) {
  return commits.length === 3 && commits.every((c) => c.commit.message.startsWith(fixPrefix));
}

export function blockingIds(body) {
  const ids = [...body.matchAll(/^\*\*(REV-\d{3}) · (?:CRITICAL|HIGH|MEDIUM)\*\*/gm)].map(
    (m) => m[1],
  );
  if (!ids.length) throw Error("No blocking findings to address.");
  return ids;
}

export function editable(path) {
  return (
    /^(src|tests|scripts|docs|specs|templates)\/[a-zA-Z0-9_./-]+\.(ts|mjs|md|json)$/.test(path) &&
    !path.split("/").some((part) => !part || part.startsWith("."))
  );
}

export function applyEdits(files, ids, edits) {
  if (!Array.isArray(edits) || edits.length > 24) throw Error("Invalid edit list.");
  const updated = new Map();
  const remaining = new Set(ids);
  for (const { id, path, before, after } of edits) {
    if (!ids.includes(id) || !editable(path) || !files.has(path))
      throw Error("Unexpected finding or file.");
    const source = updated.get(path) ?? files.get(path);
    if (
      typeof before !== "string" ||
      !before ||
      typeof after !== "string" ||
      before === after ||
      after.includes("\0") ||
      source.indexOf(before) < 0 ||
      source.indexOf(before) !== source.lastIndexOf(before)
    )
      throw Error("Expected one unique, nonempty replacement target.");
    updated.set(
      path,
      source.replace(before, () => after),
    );
    remaining.delete(id);
  }
  if (remaining.size || [...updated].some(([path, value]) => value === files.get(path)))
    throw Error("Missing or ineffective fix. Human review required.");
  return updated;
}
