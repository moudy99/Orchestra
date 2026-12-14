export type Intent = Readonly<{ id: string; kind: string }>;
export type Change = Readonly<
  | { type: "started"; cursor: string }
  | { type: "asked"; question: string }
  | { type: "answered" }
  | { type: "advanced"; to: string; intents: readonly Intent[] }
  | { type: "counted"; counter: string }
  | { type: "settled"; intentId: string }
>;
export type JournalEvent = Readonly<{
  runId: string;
  sequence: number;
  from: string;
  change: Change;
}>;
export type RunState = Readonly<{
  runId: string;
  projectId: string;
  version: number;
  sequence: number;
  cursor: string;
  counters: Readonly<Record<string, number>>;
  question: string | null;
  pending: readonly Intent[];
}>;
export type TransitionReceipt = Readonly<{
  projectId: string;
  actorId: string;
  requestKey: string;
  digest: string;
  runId: string;
  version: number;
  sequence: number;
}>;
export type Journal = {
  read(projectId: string, runId: string): Promise<RunState | undefined>;
  events(projectId: string, runId: string): Promise<readonly JournalEvent[]>;
  receipt(
    projectId: string,
    actorId: string,
    requestKey: string,
  ): Promise<TransitionReceipt | undefined>;
  commit(
    expectedVersion: number,
    next: RunState,
    events: readonly JournalEvent[],
    receipt: TransitionReceipt,
  ): Promise<"committed" | "version-conflict">;
};
export type OwnedJournal = Journal & {
  owner(projectId: string, runId: string): Promise<string | undefined>;
};
