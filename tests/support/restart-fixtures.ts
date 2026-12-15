import assert from "node:assert/strict";
import {
  archiveWorkflow,
  createWorkflow,
  publishRevision,
  readRevision,
  type LibraryResult,
} from "../../src/application/library.ts";
import type {
  Consent,
  Continuation,
  RestartDeps,
  RestartLink,
  SourceRun,
} from "../../src/application/restart.ts";
import { startRun, type StartDeps } from "../../src/application/start.ts";
import type { Destination } from "../../src/domain/binding.ts";
import type { Permission } from "../../src/domain/revision.ts";
import { runStore } from "./run-store.ts";
import { edit, hash, libraryStore, starter, type Editable } from "./workflows.ts";

export const ctx = { projectId: "P", actorId: "owner" };

export async function restartFixture() {
  const library = libraryStore();
  const created = (await createWorkflow(
    library.deps,
    ctx,
    "Checkout team",
    starter(),
  )) as LibraryResult;
  assert.ok(created.ok);
  const workflowId = created.entry.workflowId;
  const publish = async (change: (draft: Editable) => void) => {
    const latest = await library.deps.store.read("P");
    const entry = latest.entries.find((e) => e.workflowId === workflowId);
    assert.ok(entry);
    const current = await readRevision(library.deps, ctx, workflowId, entry.currentRevision);
    assert.ok(current);
    const document = edit(current.document, change);
    const published = await publishRevision(library.deps, ctx, {
      workflowId,
      expectedParent: entry.currentRevision,
      document,
    });
    assert.ok(published.ok, JSON.stringify(published));
    return published.revision;
  };
  assert.equal(await publish((d) => void (d.limits.reviewFixes = 2)), 2);
  const two = await readRevision(library.deps, ctx, workflowId, 2);
  assert.ok(two);

  const runs = runStore();
  let head = "H3";
  let ids = 0;
  const startDeps: StartDeps = {
    transact: runs.transact,
    workflow: (_p, id, revision) => {
      const index = library.snapshot("P");
      const stored = (
        JSON.parse(index) as Awaited<ReturnType<typeof library.deps.store.read>>
      ).revisions.find((r) => r.workflowId === id && r.revision === revision);
      return (
        stored && {
          workflowId: id,
          revision,
          digest: stored.executionDigest,
          definition: stored.document,
        }
      );
    },
    head: () => head,
    verified: () => true,
    newRunId: () => "run-" + ++ids,
  };
  const original = await startRun(
    startDeps,
    ctx,
    { requestId: "K0", threadId: "T1", workflowId, revision: 2, expectedHead: "H3", inputRefs: [] },
    "sha256:original",
  );
  assert.ok(original.ok);
  const source: { value: SourceRun } = {
    value: { run: original.run, status: "completed", failed: [], uncertain: [] },
  };

  const consents: Consent[] = [{ consentRef: "consent-original", subject: "sha256:original" }];
  const links: RestartLink[] = [];
  let capabilities: Permission[] = ["read-only", "isolated-test", "edit-and-commit"];
  let destinations: Destination[] = [{ instanceId: "local-a", model: "large" }];
  let accepts = true;
  const continued: Continuation[] = [];
  let starts = 0;
  const deps: RestartDeps = {
    source: async (projectId, runId) =>
      projectId === source.value.run.projectId && runId === source.value.run.runId
        ? structuredClone(source.value)
        : undefined,
    library: library.deps,
    capabilities: async () => ({ permissions: [...capabilities], destinations: [...destinations] }),
    store: {
      link: async (projectId, actorId, requestId) =>
        links.find(
          (l) => l.projectId === projectId && l.actorId === actorId && l.requestId === requestId,
        ),
      consent: async (_projectId, ref) => consents.find((c) => c.consentRef === ref),
      reserve: async (link) => {
        await Promise.resolve();
        const same = (l: RestartLink) =>
          l.projectId === link.projectId &&
          l.actorId === link.actorId &&
          l.requestId === link.requestId;
        if (links.some(same)) return "key-conflict";
        if (links.some((l) => l.consentRef === link.consentRef)) return "consent-used";
        links.push(structuredClone(link));
        return "reserved";
      },
    },
    started: (context, requestId) =>
      runs.transact(async (tx) => {
        const receipt = tx.receipt(context.projectId, context.actorId, requestId);
        return receipt && tx.run(context.projectId, receipt.runId);
      }),
    start: (context, command, digest) => {
      starts++;
      return startRun(startDeps, context, command, digest);
    },
    proceed: async (_context, continuation) => {
      if (accepts) continued.push(structuredClone(continuation));
      return accepts;
    },
    hash,
  };
  return {
    deps,
    workflowId,
    original: original.run,
    publish,
    archive: () => archiveWorkflow(library.deps, ctx, workflowId),
    grant: (subject: string, consentRef = "consent-" + consents.length) => {
      consents.push({ consentRef, subject });
      return consentRef;
    },
    setSource: (change: Partial<SourceRun>) => void (source.value = { ...source.value, ...change }),
    setCapabilities: (next: Permission[]) => void (capabilities = next),
    setDestinations: (next: Destination[]) => void (destinations = next),
    refuseControl: () => void (accepts = false),
    continued: () => structuredClone(continued),
    setHead: (next: string) => void (head = next),
    state: () => JSON.stringify([runs.state(), links, consents]),
    runs: () => runs.state().runs,
    links: () => structuredClone(links),
    starts: () => starts,
  };
}
