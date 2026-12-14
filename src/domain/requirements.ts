import { firstDuplicate } from "./evidence.ts";

export type Criterion = Readonly<{ id: string; expected: string }>;
export type Draft = Readonly<{
  draftId: string;
  goal: string;
  criteria: readonly Criterion[];
  assumptions: readonly string[];
  unresolved: readonly string[];
}>;
export type DraftChanges = Readonly<{
  added: readonly string[];
  changed: readonly string[];
  removed: readonly string[];
}>;
export type DraftProblem = "invalid-draft" | "repeated-question";

export function compareDrafts(prior: Draft | undefined, next: Draft): DraftChanges {
  const before = new Map(prior?.criteria.map((c) => [c.id, c.expected]));
  const after = new Set(next.criteria.map((c) => c.id));
  return {
    added: next.criteria.filter((c) => !before.has(c.id)).map((c) => c.id),
    changed: next.criteria
      .filter((c) => before.has(c.id) && before.get(c.id) !== c.expected)
      .map((c) => c.id),
    removed: [...before.keys()].filter((id) => !after.has(id)),
  };
}

export function checkDraft(next: Draft, answered: readonly string[]): DraftProblem | undefined {
  const ids = next.criteria.map((c) => c.id);
  const filled = [next.draftId, next.goal, ...ids, ...next.criteria.map((c) => c.expected)];
  if (!ids.length || firstDuplicate(ids) >= 0 || filled.some((text) => !text.trim()))
    return "invalid-draft";
  if (next.unresolved.some((topic) => answered.includes(topic))) return "repeated-question";
  return undefined;
}
