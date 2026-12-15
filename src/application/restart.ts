import { canonical } from "../domain/canonical.ts";
import {
  checkCapability,
  decideRestart,
  requiredPermissions,
  restartOptions,
  type Eligibility,
  type RestartFacts,
  type RestartMode,
  type RunStatus,
} from "../domain/restart.ts";
import type { Destination } from "../domain/binding.ts";
import { compareDocuments, type Permission } from "../domain/revision.ts";
import { readRevision, type LibraryDeps, type StoredRevision } from "./library.ts";
import type { Run, StartCommand, StartContext, Started } from "./start.ts";

export type SourceRun = Readonly<{
  run: Run;
  status: RunStatus;
  failed: readonly string[];
  uncertain: readonly string[];
}>;
export type Consent = Readonly<{ consentRef: string; subject: string }>;
export type NewRunMode = "rerun-snapshot" | "start-latest";
export type RestartLink = Readonly<{
  projectId: string;
  actorId: string;
  requestId: string;
  sourceRunId: string;
  mode: NewRunMode;
  workflowId: string;
  sourceRevision: number;
  selectedRevision: number;
  comparisonDigest: string;
  consentRef: string;
  newBase: string;
}>;
export type RestartStore = Readonly<{
  link: (projectId: string, actorId: string, requestId: string) => Promise<RestartLink | undefined>;
  consent: (projectId: string, consentRef: string) => Promise<Consent | undefined>;
  reserve: (link: RestartLink) => Promise<"reserved" | "consent-used" | "key-conflict">;
}>;
export type Capabilities = Readonly<{
  permissions: readonly Permission[];
  destinations: readonly Destination[];
}>;
export type Continuation =
  | Readonly<{ kind: "resume"; runId: string; requestId: string }>
  | Readonly<{ kind: "retry"; runId: string; requestId: string; assignmentId: string }>;
export type RestartDeps = Readonly<{
  source: (projectId: string, runId: string) => Promise<SourceRun | undefined>;
  library: LibraryDeps;
  capabilities: (projectId: string) => Promise<Capabilities>;
  store: RestartStore;
  started: (ctx: StartContext, requestId: string) => Promise<Run | undefined>;
  start: (ctx: StartContext, command: StartCommand, digest: string) => Promise<Started>;
  proceed: (ctx: StartContext, continuation: Continuation) => Promise<boolean>;
  hash: (text: string) => string;
}>;
export type Comparison = Readonly<{
  sourceRunId: string;
  mode: NewRunMode;
  workflowId: string;
  sourceRevision: number;
  selectedRevision: number;
  changes: readonly string[];
  addedPermissions: readonly Permission[];
  digest: string;
}>;
export type RestartChoice = Readonly<{
  sourceRunId: string;
  mode: RestartMode;
  sourceRevision: number;
  selectedRevision: number;
  comparisonDigest: string;
  newBase: string;
  requestId: string;
  consentRef: string;
  assignmentId?: string;
}>;
type Refusal = Extract<Eligibility, { ok: false }>["reason"];
export type Restarted =
  | Readonly<{ ok: true; kind: "resume"; runId: string }>
  | Readonly<{ ok: true; kind: "retry"; runId: string; assignmentId: string }>
  | Readonly<{ ok: true; kind: "new-run"; run: Run; link: RestartLink; replayed: boolean }>
  | Readonly<{ ok: false; reason: "not-found" | "key-conflict" | "consent-required" }>
  | Readonly<{ ok: false; reason: "consent-used" | "control-refused" }>
  | Readonly<{ ok: false; reason: Extract<Started, { ok: false }>["reason"] }>
  | Readonly<{ ok: false; reason: "comparison-changed"; comparison: Comparison }>
  | Readonly<{ ok: false; reason: Refusal }>;
type Refused = Exclude<Restarted, { ok: true }>;

type Loaded = Readonly<{
  source: SourceRun;
  pinned?: StoredRevision;
  latest?: StoredRevision;
  facts: RestartFacts;
}>;

async function latestOf(deps: RestartDeps, projectId: string, workflowId: string) {
  const index = await deps.library.store.read(projectId);
  const entry = index.entries.find((e) => e.workflowId === workflowId && !e.archived);
  if (!entry) return undefined;
  const current = (r: StoredRevision) =>
    r.workflowId === workflowId && r.revision === entry.currentRevision;
  return index.revisions.find(current);
}

async function load(deps: RestartDeps, ctx: StartContext, runId: string) {
  const source = await deps.source(ctx.projectId, runId);
  const run = source?.run;
  if (!source || run?.projectId !== ctx.projectId || run.runId !== runId) return;
  if (run.actorId !== ctx.actorId) return;
  const found = await readRevision(deps.library, ctx, run.workflowId, run.revision);
  const pinned = found?.executionDigest === run.snapshotDigest ? found : undefined;
  const latest = await latestOf(deps, ctx.projectId, run.workflowId);
  const { permissions, destinations } = await deps.capabilities(ctx.projectId);
  const capability = (r?: StoredRevision) =>
    r ? checkCapability(r.document, permissions, destinations) : null;
  const facts: RestartFacts = {
    status: source.status,
    failed: source.failed,
    uncertain: source.uncertain,
    snapshot: capability(pinned),
    latest: capability(latest),
  };
  return { source, pinned, latest, facts } satisfies Loaded;
}

export function approvalSubject(
  deps: Pick<RestartDeps, "hash">,
  ctx: StartContext,
  comparison: Comparison,
  newBase: string,
) {
  const { projectId, actorId } = ctx;
  return deps.hash(canonical({ projectId, actorId, comparison: comparison.digest, newBase }));
}

export async function restartChoices(deps: RestartDeps, ctx: StartContext, runId: string) {
  const loaded = await load(deps, ctx, runId);
  if (!loaded) return { ok: false, reason: "not-found" } as const;
  return { ok: true, options: restartOptions(loaded.facts) } as const;
}

function compare(deps: RestartDeps, loaded: Loaded, mode: NewRunMode): Comparison | undefined {
  const selected = mode === "start-latest" ? loaded.latest : loaded.pinned;
  if (!selected || !loaded.pinned) return undefined;
  const before = requiredPermissions(loaded.pinned.document);
  const subject = {
    sourceRunId: loaded.source.run.runId,
    mode,
    workflowId: selected.workflowId,
    sourceRevision: loaded.source.run.revision,
    selectedRevision: selected.revision,
    changes: compareDocuments(loaded.pinned.document, selected.document),
    addedPermissions: requiredPermissions(selected.document).filter((p) => !before.includes(p)),
  };
  const selectedDigest = selected.executionDigest;
  return { ...subject, digest: deps.hash(canonical({ ...subject, selectedDigest })) };
}

export async function compareRestart(
  deps: RestartDeps,
  ctx: StartContext,
  runId: string,
  mode: NewRunMode,
) {
  const loaded = await load(deps, ctx, runId);
  if (!loaded) return { ok: false, reason: "not-found" } as const;
  const eligible = decideRestart(mode, loaded.facts);
  if (!eligible.ok) return { ok: false, reason: eligible.reason } as const;
  const comparison = compare(deps, loaded, mode);
  if (!comparison) return { ok: false, reason: "not-found" } as const;
  return { ok: true, comparison } as const;
}

function matches(link: RestartLink, choice: RestartChoice) {
  return (
    link.sourceRunId === choice.sourceRunId &&
    link.mode === choice.mode &&
    link.sourceRevision === choice.sourceRevision &&
    link.selectedRevision === choice.selectedRevision &&
    link.comparisonDigest === choice.comparisonDigest &&
    link.consentRef === choice.consentRef &&
    link.newBase === choice.newBase &&
    choice.assignmentId === undefined
  );
}

async function approve(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
  loaded: Loaded,
): Promise<RestartLink | Refused> {
  const eligible = decideRestart(choice.mode, loaded.facts);
  if (!eligible.ok) return { ok: false, reason: eligible.reason };
  const comparison = compare(deps, loaded, choice.mode as NewRunMode);
  if (!comparison) return { ok: false, reason: "not-found" };
  if (
    comparison.digest !== choice.comparisonDigest ||
    comparison.sourceRevision !== choice.sourceRevision ||
    comparison.selectedRevision !== choice.selectedRevision
  )
    return { ok: false, reason: "comparison-changed", comparison };
  const consent = await deps.store.consent(ctx.projectId, choice.consentRef);
  if (consent?.subject !== approvalSubject(deps, ctx, comparison, choice.newBase))
    return { ok: false, reason: "consent-required" };
  const { projectId, actorId } = ctx;
  const { requestId, sourceRunId, consentRef, newBase } = choice;
  const { mode, workflowId, sourceRevision, selectedRevision, digest } = comparison;
  return {
    ...{ projectId, actorId, requestId, sourceRunId, mode, workflowId },
    ...{ sourceRevision, selectedRevision, comparisonDigest: digest, consentRef, newBase },
  };
}

async function startLinked(
  deps: RestartDeps,
  ctx: StartContext,
  source: SourceRun,
  link: RestartLink,
): Promise<Restarted> {
  const command: StartCommand = {
    requestId: link.requestId,
    threadId: source.run.threadId,
    workflowId: link.workflowId,
    revision: link.selectedRevision,
    expectedHead: link.newBase,
    inputRefs: source.run.inputRefs,
  };
  const started = await deps.start(ctx, command, deps.hash(canonical({ command, link })));
  if (!started.ok) return { ok: false, reason: started.reason };
  return { ok: true, kind: "new-run", run: started.run, link, replayed: started.replayed };
}

async function continueRun(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
  loaded: Loaded,
): Promise<Restarted> {
  const eligible = decideRestart(choice.mode, loaded.facts);
  if (!eligible.ok) return { ok: false, reason: eligible.reason };
  const { runId } = loaded.source.run;
  const { requestId, assignmentId } = choice;
  if (choice.mode === "resume")
    return (await deps.proceed(ctx, { kind: "resume", runId, requestId }))
      ? { ok: true, kind: "resume", runId }
      : { ok: false, reason: "control-refused" };
  if (!assignmentId || !loaded.facts.failed.includes(assignmentId))
    return { ok: false, reason: "nothing-to-retry" };
  return (await deps.proceed(ctx, { kind: "retry", runId, requestId, assignmentId }))
    ? { ok: true, kind: "retry", runId, assignmentId }
    : { ok: false, reason: "control-refused" };
}

async function resumeReservation(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
  loaded: Loaded,
  prior: RestartLink,
): Promise<Restarted> {
  if (!matches(prior, choice)) return { ok: false, reason: "key-conflict" };
  const run = await deps.started(ctx, choice.requestId);
  if (run) return { ok: true, kind: "new-run", run, link: prior, replayed: true };
  const approved = await approve(deps, ctx, choice, loaded);
  if ("ok" in approved) return approved;
  return startLinked(deps, ctx, loaded.source, prior);
}

export async function confirmRestart(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
): Promise<Restarted> {
  const loaded = await load(deps, ctx, choice.sourceRunId);
  if (!loaded) return { ok: false, reason: "not-found" };
  if (choice.mode === "resume" || choice.mode === "retry-assignment")
    return continueRun(deps, ctx, choice, loaded);
  const prior = await deps.store.link(ctx.projectId, ctx.actorId, choice.requestId);
  if (prior) return resumeReservation(deps, ctx, choice, loaded, prior);
  const approved = await approve(deps, ctx, choice, loaded);
  if ("ok" in approved) return approved;
  const reserved = await deps.store.reserve(approved);
  if (reserved !== "reserved") {
    const winner = await deps.store.link(ctx.projectId, ctx.actorId, choice.requestId);
    if (reserved === "key-conflict" && winner)
      return resumeReservation(deps, ctx, choice, loaded, winner);
    return { ok: false, reason: reserved };
  }
  return startLinked(deps, ctx, loaded.source, approved);
}
