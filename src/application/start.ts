export type StartContext = Readonly<{ projectId: string; actorId: string }>;
export type InputRef = Readonly<{ id: string; digest: string }>;
export type StartCommand = Readonly<{
  requestId: string;
  threadId: string;
  workflowId: string;
  revision: number;
  expectedHead: string;
  inputRefs: readonly InputRef[];
}>;
export type WorkflowRevision = Readonly<{
  workflowId: string;
  revision: number;
  digest: string;
  definition: unknown;
}>;
export type Run = Readonly<{
  runId: string;
  projectId: string;
  actorId: string;
  threadId: string;
  workflowId: string;
  revision: number;
  head: string;
  snapshotDigest: string;
  snapshot: unknown;
  inputRefs: readonly InputRef[];
}>;
export type StartReceipt = Readonly<{
  projectId: string;
  actorId: string;
  requestId: string;
  digest: string;
  runId: string;
}>;
export type RunEvent = Readonly<{ runId: string; sequence: number; type: "started" }>;
export type RunIntent = Readonly<{ runId: string; kind: "interview" }>;

export type StartTransaction = {
  receipt(projectId: string, actorId: string, requestId: string): StartReceipt | undefined;
  run(projectId: string, runId: string): Run | undefined;
  commit(receipt: StartReceipt, run: Run, event: RunEvent, intent: RunIntent): void;
};
export type StartDeps = Readonly<{
  transact: <T>(work: (tx: StartTransaction) => Promise<T>) => Promise<T>;
  workflow: (
    projectId: string,
    workflowId: string,
    revision: number,
  ) => WorkflowRevision | undefined;
  head: (projectId: string) => string;
  verified: (projectId: string, ref: InputRef) => boolean;
  newRunId: () => string;
}>;
export type Started =
  | Readonly<{ ok: true; run: Run; replayed: boolean }>
  | Readonly<{
      ok: false;
      reason:
        "key-conflict" | "missing-run" | "unknown-revision" | "stale-head" | "unverified-input";
      message: string;
    }>;

const messages = {
  "key-conflict": "This request key was already used with different inputs. Submit with a new key.",
  "missing-run": "This request key has a receipt but its run record is missing.",
  "unknown-revision": "The requested workflow revision is not published.",
  "stale-head": "The project head changed since the request was prepared.",
  "unverified-input": "An attached input is not a verified artifact.",
} as const;

function refuse(reason: keyof typeof messages): Started {
  return { ok: false, reason, message: messages[reason] };
}

export function startRun(
  deps: StartDeps,
  ctx: StartContext,
  command: StartCommand,
  digest: string,
): Promise<Started> {
  const runId = deps.newRunId();
  return deps.transact(async (tx): Promise<Started> => {
    const prior = tx.receipt(ctx.projectId, ctx.actorId, command.requestId);
    if (prior) {
      if (prior.digest !== digest) return refuse("key-conflict");
      const run = tx.run(ctx.projectId, prior.runId);
      return run ? { ok: true, run, replayed: true } : refuse("missing-run");
    }
    const workflow = deps.workflow(ctx.projectId, command.workflowId, command.revision);
    if (!workflow) return refuse("unknown-revision");
    const head = deps.head(ctx.projectId);
    if (head !== command.expectedHead) return refuse("stale-head");
    if (!command.inputRefs.every((ref) => deps.verified(ctx.projectId, ref)))
      return refuse("unverified-input");
    const run: Run = deepFreeze({
      runId,
      projectId: ctx.projectId,
      actorId: ctx.actorId,
      threadId: command.threadId,
      workflowId: workflow.workflowId,
      revision: workflow.revision,
      head,
      snapshotDigest: workflow.digest,
      snapshot: structuredClone(workflow.definition),
      inputRefs: command.inputRefs.map((ref) => ({ ...ref })),
    });
    const receipt = { ...ctx, requestId: command.requestId, digest, runId: run.runId };
    tx.commit(
      receipt,
      run,
      { runId: run.runId, sequence: 1, type: "started" },
      {
        runId: run.runId,
        kind: "interview",
      },
    );
    return { ok: true, run, replayed: false };
  });
}

export function readStart(deps: Pick<StartDeps, "transact">, ctx: StartContext, requestId: string) {
  return deps.transact(async (tx) => {
    const receipt = tx.receipt(ctx.projectId, ctx.actorId, requestId);
    if (!receipt) return { status: "not-found" } as const;
    const run = tx.run(ctx.projectId, receipt.runId);
    if (!run) return { status: "missing-run", runId: receipt.runId } as const;
    const { workflowId, revision, head, snapshotDigest } = run;
    const subject = { requestId, runId: run.runId, workflowId, revision, head, snapshotDigest };
    return { status: "found", ...subject, digest: receipt.digest } as const;
  });
}

export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
