import { canonical } from "../domain/canonical.ts";
import {
  checkCompletion,
  requiredProofs,
  type Claim,
  type CompletionFacts,
  type FinalIndex,
  type Proof,
} from "../domain/completion.ts";
import type { Intent } from "./ports/journal.ts";
import { saveArtifact, type ArtifactDeps, type Draft } from "./save-artifact.ts";
import type { Journey } from "./test-revision.ts";

export type Terminal = Readonly<{
  runId: string;
  head: string;
  key: string;
  claim: Claim;
  report: Proof;
  proofs: readonly Proof[];
}>;
export type FinalTransaction = {
  journey(projectId: string, runId: string): Journey | undefined;
  terminal(projectId: string, runId: string): Terminal | undefined;
  saveTerminal(projectId: string, terminal: Terminal): void;
  enqueue(projectId: string, intent: Intent): void;
};
export type FinalizeDeps = Readonly<{
  transact: <T>(work: (tx: FinalTransaction) => Promise<T>) => Promise<T>;
  facts: (projectId: string, runId: string, head: string) => Promise<CompletionFacts | undefined>;
  available: (projectId: string, proof: Proof) => Promise<boolean>;
  render: (index: FinalIndex) => Draft;
  artifacts: ArtifactDeps;
}>;
export type Finalized =
  | Readonly<{ kind: "completed"; terminal: Terminal; replay: boolean }>
  | Readonly<{ kind: "paused"; missing: readonly string[] }>
  | Readonly<{ kind: "held"; reason: "not-requested" | "stale-head" | "save-failed" }>
  | Readonly<{ kind: "conflict" | "not-found" }>;
export type Reopened =
  | Readonly<{ kind: "completed"; terminal: Terminal; unavailable: readonly string[] }>
  | Readonly<{ kind: "not-found" }>;

function replay(prior: Terminal, claim: Claim): Finalized {
  return canonical(prior.claim) === canonical(claim)
    ? { kind: "completed", terminal: prior, replay: true }
    : { kind: "conflict" };
}

async function unavailableIds(deps: FinalizeDeps, projectId: string, proofs: readonly Proof[]) {
  const checked = await Promise.all(proofs.map((p) => deps.available(projectId, p)));
  return proofs.filter((_, i) => !checked[i]).map((p) => p.id);
}

function commit(deps: FinalizeDeps, projectId: string, terminal: Terminal): Promise<Finalized> {
  return deps.transact(async (tx): Promise<Finalized> => {
    const prior = tx.terminal(projectId, terminal.runId);
    if (prior) return replay(prior, terminal.claim);
    if (tx.journey(projectId, terminal.runId)?.finalRequest !== terminal.head)
      return { kind: "held", reason: "stale-head" };
    tx.saveTerminal(projectId, terminal);
    tx.enqueue(projectId, { id: terminal.key, kind: "complete" });
    return { kind: "completed", terminal, replay: false };
  });
}

export async function finalizeRun(
  deps: FinalizeDeps,
  projectId: string,
  runId: string,
  claim: Claim,
): Promise<Finalized> {
  const state = await deps.transact(async (tx) => ({
    journey: tx.journey(projectId, runId),
    terminal: tx.terminal(projectId, runId),
  }));
  if (state.terminal) return replay(state.terminal, claim);
  if (!state.journey) return { kind: "not-found" };
  const head = state.journey.finalRequest;
  if (head === null) return { kind: "held", reason: "not-requested" };
  const facts = await deps.facts(projectId, runId, head);
  if (!facts) return { kind: "not-found" };
  const unavailable = await unavailableIds(deps, projectId, requiredProofs(facts));
  const verdict = checkCompletion(facts, claim, new Set(unavailable));
  if (!verdict.ok) return { kind: "paused", missing: verdict.missing };
  const saved = await saveArtifact(deps.artifacts, projectId, deps.render(verdict.index));
  if (!saved.ok)
    return saved.reason === "conflict"
      ? { kind: "conflict" }
      : { kind: "held", reason: "save-failed" };
  const report = { id: saved.artifact.artifactId, digest: saved.artifact.digest };
  const proofs = verdict.index.artifacts;
  return commit(deps, projectId, { runId, head, key: "complete:" + head, claim, report, proofs });
}

export async function openFinal(
  deps: FinalizeDeps,
  projectId: string,
  runId: string,
): Promise<Reopened> {
  const terminal = await deps.transact(async (tx) => tx.terminal(projectId, runId));
  if (!terminal) return { kind: "not-found" };
  const unavailable = await unavailableIds(deps, projectId, [terminal.report, ...terminal.proofs]);
  return { kind: "completed", terminal, unavailable };
}
