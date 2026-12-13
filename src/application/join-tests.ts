import {
  acceptReport,
  retrySlot,
  type Arrival,
  type Joined,
  type Retried,
  type TestGroup,
} from "../domain/test-group.ts";
import type { Intent } from "./ports/journal.ts";

export type GroupTransaction = {
  group(projectId: string, groupId: string): TestGroup | undefined;
  save(projectId: string, group: TestGroup): void;
  enqueue(projectId: string, intent: Intent): void;
};
export type GroupDeps = Readonly<{
  transact: <T>(work: (tx: GroupTransaction) => Promise<T>) => Promise<T>;
}>;
export type JoinResult = Joined | Readonly<{ kind: "not-found" }>;

export function joinTests(
  deps: GroupDeps,
  projectId: string,
  groupId: string,
  arrival: Arrival,
): Promise<JoinResult> {
  return deps.transact(async (tx): Promise<JoinResult> => {
    const group = tx.group(projectId, groupId);
    if (!group) return { kind: "not-found" };
    const result = acceptReport(group, arrival);
    if (result.kind !== "accepted") return result;
    tx.save(projectId, result.group);
    if (result.joined && result.group.joinKey)
      tx.enqueue(projectId, { id: result.group.joinKey, kind: "validate" });
    return result;
  });
}

export type Retry = Readonly<{ assignmentId: string; attemptId: string; reopen?: boolean }>;

export function retryTester(
  deps: GroupDeps,
  projectId: string,
  groupId: string,
  { assignmentId, attemptId, reopen = false }: Retry,
): Promise<Retried | Readonly<{ ok: false; reason: "not-found" }>> {
  return deps.transact(async (tx) => {
    const group = tx.group(projectId, groupId);
    if (!group) return { ok: false, reason: "not-found" } as const;
    const result = retrySlot(group, assignmentId, attemptId, reopen);
    if (result.ok) tx.save(projectId, result.group);
    return result;
  });
}
