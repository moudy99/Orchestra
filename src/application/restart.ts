import { canonical } from "../domain/canonical.ts";
import {
  decideRestart,
  missingPermissions,
  requiredPermissions,
  restartOptions,
  type Eligibility,
  type RestartFacts,
  type RestartMode,
  type RunStatus,
} from "../domain/restart.ts";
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
export type RestartLink = Readonly<{
  projectId: string;
  requestId: string;
  sourceRunId: string;
  mode: NewRunMode;
  workflowId: string;
  selectedRevision: number;
  comparisonDigest: string;
  consentRef: string;
  newBase: string;
}>;
export type RestartStore = Readonly<{
  link: (projectId: string, requestId: string) => Promise<RestartLink | undefined>;
  consent: (projectId: string, consentRef: string) => Promise<Consent | undefined>;
  reserve: (link: RestartLink) => Promise<"reserved" | "consent-used" | "key-conflict">;
}>;
export type RestartDeps = Readonly<{
  source: (projectId: string, runId: string) => Promise<SourceRun | undefined>;
  library: LibraryDeps;
  capabilities: (projectId: string) => Promise<readonly Permission[]>;
  store: RestartStore;
  start: (ctx: StartContext, command: StartCommand, digest: string) => Promise<Started>;
  hash: (text: string) => string;
}>;
export type NewRunMode = "rerun-snapshot" | "start-latest";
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
export type Restarted =
  | Readonly<{ ok: true; kind: "resume"; runId: string }>
  | Readonly<{ ok: true; kind: "retry"; runId: string; assignmentId: string }>
  | Readonly<{ ok: true; kind: "new-run"; run: Run; link: RestartLink; replayed: boolean }>
  | Readonly<{ ok: false; reason: "not-found" | "key-conflict" | "consent-required" }>
  | Readonly<{ ok: false; reason: "consent-used" | Extract<Started, { ok: false }>["reason"] }>
  | Readonly<{ ok: false; reason: "comparison-changed"; comparison: Comparison }>
  | Readonly<{ ok: false; reason: Extract<Eligibility, { ok: false }>["reason"] }>;

type Loaded = Readonly<{
  source: SourceRun;
  pinned?: StoredRevision;
  latest?: StoredRevision;
  facts: RestartFacts;
}>;

async function load(deps: RestartDeps, ctx: StartContext, runId: string) {
  const source = await deps.source(ctx.projectId, runId);
  if (!source || source.run.projectId !== ctx.projectId || source.run.runId !== runId) return;
  const { workflowId, revision, snapshotDigest } = source.run;
  const pinned = await readRevision(deps.library, ctx, workflowId, revision);
  const verified = pinned?.executionDigest === snapshotDigest ? pinned : undefined;
  const index = await deps.library.store.read(ctx.projectId);
  const entry = index.entries.find((e) => e.workflowId === workflowId && !e.archived);
  const latest = entry
    ? index.revisions.find(
        (r) => r.workflowId === workflowId && r.revision === entry.currentRevision,
      )
    : undefined;
  const available = await deps.capabilities(ctx.projectId);
  const missing = (r?: StoredRevision) =>
    r ? missingPermissions(requiredPermissions(r.document), available) : null;
  const facts: RestartFacts = {
    status: source.status,
    failed: source.failed,
    uncertain: source.uncertain,
    snapshotMissing: missing(verified),
    latestMissing: missing(latest),
  };
  return { source, pinned: verified, latest, facts } satisfies Loaded;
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
    selectedDigest: selected.executionDigest,
    changes: compareDocuments(loaded.pinned.document, selected.document),
    addedPermissions: requiredPermissions(selected.document).filter((p) => !before.includes(p)),
  };
  const { selectedDigest, ...shown } = subject;
  return { ...shown, digest: deps.hash(canonical({ ...subject, selectedDigest })) };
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

function linkOf(ctx: StartContext, choice: RestartChoice, comparison: Comparison): RestartLink {
  return {
    projectId: ctx.projectId,
    requestId: choice.requestId,
    sourceRunId: choice.sourceRunId,
    mode: comparison.mode,
    workflowId: comparison.workflowId,
    selectedRevision: comparison.selectedRevision,
    comparisonDigest: comparison.digest,
    consentRef: choice.consentRef,
    newBase: choice.newBase,
  };
}

function matches(link: RestartLink, choice: RestartChoice) {
  return (
    link.sourceRunId === choice.sourceRunId &&
    link.mode === choice.mode &&
    link.selectedRevision === choice.selectedRevision &&
    link.comparisonDigest === choice.comparisonDigest &&
    link.consentRef === choice.consentRef &&
    link.newBase === choice.newBase
  );
}

async function reserveNewRun(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
  loaded: Loaded,
): Promise<RestartLink | Exclude<Restarted, { ok: true }>> {
  const mode = choice.mode as NewRunMode;
  const comparison = compare(deps, loaded, mode);
  if (!comparison) return { ok: false, reason: "not-found" };
  if (
    comparison.digest !== choice.comparisonDigest ||
    comparison.sourceRevision !== choice.sourceRevision ||
    comparison.selectedRevision !== choice.selectedRevision
  )
    return { ok: false, reason: "comparison-changed", comparison };
  const consent = await deps.store.consent(ctx.projectId, choice.consentRef);
  if (consent?.subject !== comparison.digest) return { ok: false, reason: "consent-required" };
  const link = linkOf(ctx, choice, comparison);
  const reserved = await deps.store.reserve(link);
  if (reserved === "reserved") return link;
  const winner = await deps.store.link(ctx.projectId, choice.requestId);
  if (reserved === "key-conflict" && winner && matches(winner, choice)) return winner;
  return { ok: false, reason: reserved };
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

function continueRun(choice: RestartChoice, loaded: Loaded): Restarted {
  const runId = loaded.source.run.runId;
  if (choice.mode === "resume") return { ok: true, kind: "resume", runId };
  const { assignmentId } = choice;
  if (!assignmentId || !loaded.facts.failed.includes(assignmentId))
    return { ok: false, reason: "nothing-to-retry" };
  return { ok: true, kind: "retry", runId, assignmentId };
}

export async function confirmRestart(
  deps: RestartDeps,
  ctx: StartContext,
  choice: RestartChoice,
): Promise<Restarted> {
  const loaded = await load(deps, ctx, choice.sourceRunId);
  if (!loaded) return { ok: false, reason: "not-found" };
  const prior = await deps.store.link(ctx.projectId, choice.requestId);
  if (prior)
    return matches(prior, choice)
      ? startLinked(deps, ctx, loaded.source, prior)
      : { ok: false, reason: "key-conflict" };
  const eligible = decideRestart(choice.mode, loaded.facts);
  if (!eligible.ok) return { ok: false, reason: eligible.reason };
  if (choice.mode === "resume" || choice.mode === "retry-assignment")
    return continueRun(choice, loaded);
  const reserved = await reserveNewRun(deps, ctx, choice, loaded);
  if ("ok" in reserved) return reserved;
  return startLinked(deps, ctx, loaded.source, reserved);
}
