import {
  adjudicate,
  type Defect,
  type Disposition,
  type Unresolved,
} from "../domain/defect-decisions.ts";
import { indexObservations, type Observation } from "../domain/issues.ts";
import type { TestGroup } from "../domain/test-group.ts";
import type { Intent } from "./ports/journal.ts";

export type DefectTransaction = {
  group(projectId: string, groupId: string): TestGroup | undefined;
  observations(projectId: string, groupId: string): readonly Observation[];
  defects(projectId: string, groupId: string): readonly Defect[] | undefined;
  save(projectId: string, groupId: string, defects: readonly Defect[]): void;
  enqueue(projectId: string, intent: Intent): void;
};
export type DefectDeps = Readonly<{
  transact: <T>(work: (tx: DefectTransaction) => Promise<T>) => Promise<T>;
}>;
export type DefectBatch = Readonly<{
  links: readonly (readonly string[])[];
  dispositions: readonly Disposition[];
}>;
export type Recheck = Readonly<{ canonicalId: string; reproduction: string }>;
export type Recorded =
  | Readonly<{
      kind: "routed" | "already-recorded";
      defects: readonly Defect[];
      rechecks: readonly Recheck[];
    }>
  | Readonly<{ kind: "blocked"; unresolved: readonly Unresolved[] }>
  | Readonly<{ kind: "not-found" | "not-joined" }>;

export function recordDefects(
  deps: DefectDeps,
  projectId: string,
  groupId: string,
  batch: DefectBatch,
): Promise<Recorded> {
  return deps.transact(async (tx): Promise<Recorded> => {
    const group = tx.group(projectId, groupId);
    if (!group) return { kind: "not-found" };
    if (group.joinKey === null) return { kind: "not-joined" };
    const prior = tx.defects(projectId, groupId);
    if (prior) return { kind: "already-recorded", defects: prior, rechecks: rechecks(prior) };
    const index = indexObservations(tx.observations(projectId, groupId), batch.links);
    const result = adjudicate(index, batch.dispositions, group.reviewedHead);
    if (result.kind === "blocked") return result;
    tx.save(projectId, groupId, result.defects);
    for (const defect of result.required)
      tx.enqueue(projectId, { id: "plan:" + defect.canonicalId, kind: "plan" });
    return { kind: "routed", defects: result.defects, rechecks: rechecks(result.defects) };
  });
}

function rechecks(defects: readonly Defect[]): readonly Recheck[] {
  return defects
    .filter((d) => d.decision === "valid")
    .map((d) => ({ canonicalId: d.canonicalId, reproduction: d.reproduction }));
}
