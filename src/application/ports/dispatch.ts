export type AttemptStatus =
  "pending" | "claimed" | "sending" | "acknowledged" | "uncertain" | "settled";
export type Operation = Readonly<{
  projectId: string;
  runId: string;
  operationKey: string;
  visitId: string;
  assignmentId: string;
  status: AttemptStatus;
  attemptId?: string;
  claimToken?: string;
  claimExpiresAt?: number;
  externalId?: string;
  rejection?: string;
  priorAttempts?: readonly PriorAttempt[];
}>;
export type PriorAttempt = Readonly<{ attemptId: string; status: AttemptStatus }>;
export type DispatchRequest = Readonly<{
  effectKey: string;
  runId: string;
  visitId: string;
  assignmentId: string;
  attemptId: string;
}>;
export type DispatchOutcome = Readonly<
  | { kind: "accepted"; externalId: string }
  | { kind: "result"; externalId: string }
  | { kind: "rejected"; reason: string }
  | { kind: "uncertain" }
  | { kind: "unsent" }
>;
export type Lookup = Exclude<DispatchOutcome, { kind: "unsent" }> | Readonly<{ kind: "not-found" }>;
export type Dispatcher = {
  send(request: DispatchRequest): Promise<DispatchOutcome>;
  lookup(effectKey: string): Promise<Lookup>;
};
export type OperationStore = {
  get(projectId: string, operationKey: string): Promise<Operation | undefined>;
  compareAndSet(
    expected: Pick<Operation, "projectId" | "operationKey" | "status" | "claimToken" | "attemptId">,
    next: Operation,
  ): Promise<boolean>;
};
