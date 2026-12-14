import type { Budget } from "../../domain/budget.ts";
import type { Binding, Failure, Route } from "../../domain/binding.ts";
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
  route?: Route;
  failure?: Failure;
  priorAttempts?: readonly PriorAttempt[];
}>;
export type PriorAttempt = Readonly<{
  attemptId: string;
  status: AttemptStatus;
  binding?: Binding;
  failure?: Failure;
}>;
export type DispatchRequest = Readonly<{
  effectKey: string;
  binding?: Binding;
  inputDigests?: readonly string[];
  newThread?: true;
  runId: string;
  visitId: string;
  assignmentId: string;
  attemptId: string;
}>;
export type DispatchOutcome = Readonly<
  | { kind: "accepted"; externalId: string }
  | { kind: "result"; externalId: string }
  | { kind: "rejected"; reason: string }
  | { kind: "refused"; failure: Failure }
  | { kind: "uncertain" }
  | { kind: "unsent" }
>;
export type Lookup =
  | (Exclude<DispatchOutcome, { kind: "unsent" }> & { readonly attemptId?: string })
  | Readonly<{ kind: "not-found" }>;
export type Dispatcher = {
  send(request: DispatchRequest): Promise<DispatchOutcome>;
  lookup(effectKey: string, attemptId?: string): Promise<Lookup>;
};
export type OperationStore = {
  get(projectId: string, operationKey: string): Promise<Operation | undefined>;
  // Routed stores apply the budget update and operation CAS in one transaction.
  finish?(
    expected: Operation,
    next: Operation,
    close: (budget: Budget, now: number) => Budget,
  ): Promise<boolean>;
  compareAndSet(
    expected: Pick<Operation, "projectId" | "operationKey" | "status" | "claimToken" | "attemptId">,
    next: Operation,
  ): Promise<boolean>;
};
