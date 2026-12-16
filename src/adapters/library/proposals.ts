import { join } from "node:path";
import { createWorkflow, publishRevision } from "../../application/library.ts";
import { canonical } from "../../domain/canonical.ts";
import type { WorkflowDocument } from "../../domain/revision.ts";
import {
  changed,
  checkDocument,
  context,
  done,
  guarded,
  readDocument,
  refused,
  summary,
  type CliEnv,
  type CliOutcome,
} from "./cli.ts";
import { unlinkedPath } from "./io.ts";

const attemptPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const digestPattern = /^[0-9a-f]{64}$/;
const idPattern = /^[a-z][a-z0-9-]{0,63}$/;
const threadPattern = /^[A-Za-z0-9._:-]{1,128}$/;
const namePattern = /^[^\p{Cc}\p{Cf}]{1,200}$/u;

export type Proposal = Readonly<{
  attempt: string;
  id: string;
  name: string;
  parent: number | null;
  thread: string | null;
  digest: string;
  document: WorkflowDocument;
}>;

export type Reviewed =
  | Readonly<{ ok: true; proposal: Proposal; summary: ReturnType<typeof summary> }>
  | Readonly<{ ok: false; reason: string }>;

function fieldsOf(value: unknown) {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  if (!namePattern.test(name)) return null;
  const parent = record.parent ?? null;
  const thread = typeof record.thread === "string" ? record.thread : "";
  if (typeof record.id !== "string" || !idPattern.test(record.id)) return null;
  if (parent !== null && !(Number.isSafeInteger(parent) && (parent as number) >= 1)) return null;
  if (!threadPattern.test(thread)) return null;
  return {
    attempt: record.attempt,
    id: record.id,
    name,
    parent: parent as number | null,
    thread: thread === "new" ? null : thread,
    digest: record.digest,
    document: record.document,
  };
}

export function reviewProposal(env: CliEnv, attempt: string, hex: string): Reviewed {
  if (!attemptPattern.test(attempt) || !digestPattern.test(hex))
    return { ok: false, reason: "The proposal reference is malformed" };
  const path = unlinkedPath(env.proposals, join(env.proposals, hex + ".json"), env.io);
  const read = readDocument(path, env.io);
  if (!read.ok) return { ok: false, reason: read.reason };
  const fields = fieldsOf(read.value);
  if (fields === null) return { ok: false, reason: "The proposal is malformed" };
  if (fields.attempt !== attempt)
    return { ok: false, reason: "A newer attempt replaced this proposal" };
  const checked = checkDocument(fields.document, env.hash);
  if (!checked.ok) return { ok: false, reason: "The proposal does not pass the checks" };
  const digest = env.hash(JSON.stringify(checked.document));
  if (digest !== "sha256:" + hex || fields.digest !== digest)
    return { ok: false, reason: "The proposal does not match its digest" };
  const proposal = { ...fields, attempt, digest, document: checked.document };
  return { ok: true, proposal, summary: summary(checked.document) };
}

async function create(env: CliEnv, proposal: Proposal): Promise<CliOutcome> {
  return guarded(env, async (library) => {
    const index = await library.store.read(context.projectId);
    const taken = index.entries.find((entry) => entry.workflowId === proposal.id);
    if (taken) {
      const first = index.revisions.find(
        (r) => r.workflowId === proposal.id && r.revision === 1 && taken.currentRevision === 1,
      );
      if (first && canonical(first.document) === canonical(proposal.document))
        return done({ id: proposal.id, revision: 1, replayed: true });
      return refused("id-taken", { id: proposal.id });
    }
    const bound = { ...library, newWorkflowId: () => proposal.id };
    return changed(
      env,
      library,
      await createWorkflow(bound, context, proposal.name, proposal.document),
    );
  });
}

export type Shown = Readonly<{ id: string; name: string; parent: number | null }>;

export async function saveAsked(
  env: CliEnv,
  attempt: string,
  reference: string,
): Promise<CliOutcome> {
  const hex = /([0-9a-f]{64})(?:\.json)?$/.exec(reference)?.[1] ?? "";
  const reviewed = reviewProposal(env, attempt, hex);
  if (!reviewed.ok) return refused("proposal", { message: reviewed.reason });
  const { id, name, parent } = reviewed.proposal;
  return saveProposal(env, attempt, hex, { id, name, parent });
}

export async function saveProposal(
  env: CliEnv,
  attempt: string,
  hex: string,
  shown: Shown,
): Promise<CliOutcome> {
  const reviewed = reviewProposal(env, attempt, hex);
  if (!reviewed.ok) return refused("proposal", { message: reviewed.reason });
  const { proposal } = reviewed;
  const same =
    proposal.id === shown.id && proposal.name === shown.name && proposal.parent === shown.parent;
  if (!same) return refused("proposal", { message: "The proposal changed after it was shown" });
  if (proposal.parent === null) return create(env, proposal);
  const draft = {
    workflowId: proposal.id,
    expectedParent: proposal.parent,
    document: proposal.document,
  };
  return guarded(env, async (library) => {
    const index = await library.store.read(context.projectId);
    const entry = index.entries.find((e) => e.workflowId === proposal.id);
    if (entry && entry.name !== proposal.name)
      return refused("name-mismatch", { id: proposal.id, name: entry.name });
    return changed(env, library, await publishRevision(library, context, draft));
  });
}
