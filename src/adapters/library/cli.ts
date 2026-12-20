import { randomUUID } from "node:crypto";
import { isAbsolute, join } from "node:path";
import { compileWorkflow } from "../../application/compile-workflow.ts";
import { maxPackageBytes } from "../../application/exchange-workflow.ts";
import {
  archiveWorkflow,
  bindStarterModels,
  duplicateWorkflow,
  installStarter,
  listWorkflows,
  renameWorkflow,
  restoreWorkflow,
  squadId,
  starterId,
  type LibraryContext,
  type LibraryDeps,
  type LibraryResult,
} from "../../application/library.ts";
import { scanCredentials } from "../../application/scan-credentials.ts";
import type { Diagnostic, ModelBinding, WorkflowDocument } from "../../domain/revision.ts";
import { decodeWorkflow } from "../contracts/workflow.ts";
import { fileLibraryStore, RefusedLibrary } from "./file-store.ts";
import { RefusedPath, unlinkedPath, type FileIo } from "./io.ts";
import { libraryLock, lockAddress } from "./lock.ts";
import { publishSnapshot } from "./publish.ts";

const idPattern = /^[a-z][a-z0-9-]{0,63}$/;
const newName = /^.{1,50}$/;
const storedName = /^.{1,200}$/;
const nameRequired = "A name of 1 to 50 characters is required";
const threadPattern = /^[A-Za-z0-9._:-]{1,128}$/;

export type CliEnv = Readonly<{
  root: string;
  proposals: string;
  interfaceFolders: readonly string[];
  io: FileIo;
  hash: (text: string) => string;
  now: () => Date;
  newWorkflowId: () => string;
  starter: () => WorkflowDocument;
  squad?: () => WorkflowDocument;
}>;
export type CliOutcome = Readonly<{ code: number; body: unknown }>;

type Args = Readonly<{
  command: string;
  positional: readonly string[];
  flags: Readonly<Record<string, string>>;
}>;

export const context: LibraryContext = { projectId: "local", actorId: "orchestra-lib" };

export function refused(reason: string, extra: Readonly<Record<string, unknown>> = {}): CliOutcome {
  return { code: 1, body: { ok: false, reason, ...extra } };
}

function usage(reason: string): CliOutcome {
  return { code: 2, body: { ok: false, reason } };
}

export function done(body: Readonly<Record<string, unknown>>): CliOutcome {
  return { code: 0, body: { ok: true, ...body } };
}

export function parseArgs(argv: readonly string[]): Args {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) flags[token.slice(2)] = "true";
    else {
      flags[token.slice(2)] = next;
      i++;
    }
  }
  const [command = "", ...rest] = positional;
  return { command, positional: rest, flags };
}

function positive(value: string | undefined) {
  if (value === undefined) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 1 ? number : undefined;
}

function checkedName(value: string | undefined, pattern = newName) {
  return value !== undefined && pattern.test(value.trim()) ? value.trim() : undefined;
}

function resultBody(result: LibraryResult): CliOutcome {
  if (result.ok) return done({ id: result.entry.workflowId, revision: result.revision });
  const { ok: _ok, ...rest } = result;
  return { code: 1, body: { ok: false, ...rest } };
}

function diagnosticsBody(diagnostics: readonly Diagnostic[]) {
  return diagnostics.map((d) => ({ path: d.path, message: d.message, code: d.code }));
}

type ReadDocument =
  Readonly<{ ok: true; text: string; value: unknown }> | Readonly<{ ok: false; reason: string }>;

export function readDocument(path: string, io: FileIo): ReadDocument {
  if (!isAbsolute(path)) return { ok: false, reason: "A file path must be absolute" };
  const stat = io.lstat(path);
  if (!stat || stat.directory) return { ok: false, reason: "The file does not exist" };
  if (stat.link) return { ok: false, reason: "The file is a link" };
  if (stat.bytes > maxPackageBytes) return { ok: false, reason: "The file exceeds 1 MiB" };
  const text = io.readText(path);
  if (text === undefined) return { ok: false, reason: "The file cannot be read" };
  try {
    return { ok: true, text, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: "The file is not JSON" };
  }
}

export type Checked =
  | Readonly<{ ok: true; document: WorkflowDocument }>
  | Readonly<{ ok: false; reason: string; diagnostics: readonly Diagnostic[] }>;

export function checkDocumentAt(path: string, env: CliEnv): Checked {
  const read = readDocument(path, env.io);
  if (!read.ok) return { ok: false, reason: read.reason, diagnostics: [] };
  return checkDocument(read.value, env.hash);
}

export function checkDocument(value: unknown, hash: (text: string) => string): Checked {
  const decoded = decodeWorkflow(value);
  if (!decoded.ok) return { ok: false, reason: "invalid", diagnostics: decoded.diagnostics };
  const compiled = compileWorkflow(decoded.document, hash);
  if (!compiled.ok) return { ok: false, reason: "invalid", diagnostics: compiled.diagnostics };
  const credentials = scanCredentials(decoded.document);
  if (credentials.length)
    return { ok: false, reason: "credential-material", diagnostics: credentials };
  return { ok: true, document: decoded.document };
}

function bindingOf(document: WorkflowDocument, slot: string) {
  return Object.hasOwn(document.modelSlots, slot) ? document.modelSlots[slot] : null;
}

export function summary(document: WorkflowDocument) {
  return {
    entry: document.entry,
    approval: document.policy.approval,
    agents: document.roles.map((role) => ({
      role: role.id,
      name: role.name,
      permission: role.permission,
      slot: role.model.primary,
      model: bindingOf(document, role.model.primary),
      fallbacks: role.model.fallbacks.map((slot) => bindingOf(document, slot)),
    })),
    route: document.nodes.map((node) => ({
      node: node.id,
      kind: node.kind,
      agents: node.assignments.map((assignment) => assignment.role),
      overrides: node.assignments.flatMap((assignment) =>
        assignment.model
          ? [{ role: assignment.role, model: bindingOf(document, assignment.model.primary) }]
          : [],
      ),
      outcomes: node.edges.map((edge) => edge.outcome + ">" + edge.to),
    })),
    limits: document.limits,
  };
}

function deps(env: CliEnv): LibraryDeps {
  return {
    store: fileLibraryStore(env.root, env.io, env.hash),
    hash: env.hash,
    newWorkflowId: env.newWorkflowId,
    now: () => env.now().toISOString(),
  };
}

async function republish(env: CliEnv, library: LibraryDeps) {
  const index = await library.store.read(context.projectId);
  return publishSnapshot(index, env.interfaceFolders, env.io, env.now().toISOString());
}

export async function guarded(env: CliEnv, work: (library: LibraryDeps) => Promise<CliOutcome>) {
  try {
    const root = env.io.lstat(env.root);
    if (root && !root.directory && !root.link)
      return refused("unusable-root", { message: "The library folder is not a folder" });
    const lease = await libraryLock(env.root);
    if (!lease) return refused("contended", { lock: lockAddress(env.root) });
    try {
      return await work(deps(env));
    } finally {
      await lease.release();
    }
  } catch (error) {
    if (error instanceof RefusedPath || error instanceof RefusedLibrary)
      return refused("refused", { message: error.message });
    return refused("failed", { message: error instanceof Error ? error.message : "Unknown" });
  }
}

export async function changed(env: CliEnv, library: LibraryDeps, result: LibraryResult) {
  const body = resultBody(result);
  if (body.code !== 0) return body;
  const written = body.body as Record<string, unknown>;
  try {
    return done({ ...written, published: await republish(env, library) });
  } catch (error) {
    return done({ ...written, published: [], publishError: String((error as Error).message) });
  }
}

function requireId(value: string | undefined): CliOutcome | string {
  return value !== undefined && idPattern.test(value) ? value : usage("An id is required");
}

async function listCommand(env: CliEnv) {
  return guarded(env, async (library) => {
    const active = await listWorkflows(library, context);
    const archived = await listWorkflows(library, context, "", true);
    const index = await library.store.read(context.projectId);
    const damaged = new Set(index.damaged ?? []);
    return done({
      recovered: index.recovered === true,
      orchestrations: [...active, ...archived].map((entry) => ({
        id: entry.workflowId,
        name: entry.name,
        revision: entry.currentRevision,
        archived: entry.archived,
        starter: entry.builtIn,
        damaged: damaged.has(entry.workflowId),
        updatedAt: entry.updatedAt,
      })),
    });
  });
}

async function showCommand(env: CliEnv, args: Args) {
  const id = requireId(args.positional[0]);
  if (typeof id !== "string") return id;
  const wanted = args.flags.revision === undefined ? undefined : positive(args.flags.revision);
  if (args.flags.revision !== undefined && wanted === undefined)
    return usage("A revision is 1 or more");
  return guarded(env, async (library) => {
    const index = await library.store.read(context.projectId);
    const entry = index.entries.find((e) => e.workflowId === id);
    if (!entry) return refused("not-found");
    const revision = wanted ?? entry.currentRevision;
    const broken = (index.broken ?? []).some(
      (key) => key.workflowId === id && key.revision === revision,
    );
    const stored = index.revisions.find((r) => r.workflowId === id && r.revision === revision);
    if (!stored) {
      const kept = (index.quarantined ?? []).find(
        (r) => r.workflowId === id && r.revision === revision,
      );
      if (!kept) return refused("not-found", { damaged: true });
      if (args.flags.runnable === "true") return refused("damaged", { id, revision });
      return done({
        id,
        name: entry.name,
        revision,
        current: entry.currentRevision,
        archived: entry.archived,
        starter: entry.builtIn,
        damaged: true,
        recovered: index.recovered === true,
        digest: kept.executionDigest,
        document: kept.document,
        summary: null,
      });
    }
    const damaged = (index.damaged ?? []).includes(id) || broken;
    if (damaged && args.flags.runnable === "true") return refused("damaged", { id, revision });
    return done({
      id,
      name: entry.name,
      revision,
      current: entry.currentRevision,
      archived: entry.archived,
      starter: entry.builtIn,
      damaged,
      recovered: index.recovered === true,
      digest: stored.executionDigest,
      document: stored.document,
      summary: summary(stored.document),
    });
  });
}

async function checkCommand(env: CliEnv, args: Args) {
  const path = args.positional[0];
  if (path === undefined) return usage("A file is required");
  const checked = checkDocumentAt(path, env);
  if (!checked.ok)
    return {
      code: 1,
      body: {
        ok: false,
        reason: checked.reason,
        diagnostics: diagnosticsBody(checked.diagnostics),
      },
    };
  return done({ summary: summary(checked.document) });
}

function proposalOf(env: CliEnv, args: Args, document: WorkflowDocument, name: string) {
  const text = JSON.stringify(document);
  const digest = env.hash(text);
  const file = unlinkedPath(env.proposals, join(env.proposals, digest.slice(7) + ".json"), env.io);
  const proposal = {
    attempt: randomUUID(),
    id: args.flags.id,
    name,
    parent: positive(args.flags.parent) ?? null,
    thread: args.flags.thread,
    digest,
    document,
  };
  return { file, proposal, write: () => env.io.writeAtomic(file, JSON.stringify(proposal) + "\n") };
}

async function proposeCommand(env: CliEnv, args: Args) {
  const path = args.positional[0];
  if (path === undefined) return usage("A file is required");
  const id = requireId(args.flags.id);
  if (typeof id !== "string") return id;
  const name = checkedName(args.flags.name, args.flags.parent === undefined ? newName : storedName);
  if (!name) return usage(nameRequired);
  if (!threadPattern.test(args.flags.thread ?? "")) return usage("A thread id is required");
  if (args.flags.parent !== undefined && positive(args.flags.parent) === undefined)
    return usage("A parent is 1 or more");
  const checked = checkDocumentAt(path, env);
  if (!checked.ok)
    return {
      code: 1,
      body: {
        ok: false,
        reason: checked.reason,
        diagnostics: diagnosticsBody(checked.diagnostics),
      },
    };
  const body = proposalOf(env, args, checked.document, name);
  await body.write();
  return done({ attempt: body.proposal.attempt, proposal: body.file });
}

const starterModels: Readonly<Record<string, ModelBinding>> = {
  reasoning: { instanceId: "claudeAgent", model: "claude-opus-5-5" },
  coding: { instanceId: "codex", model: "gpt-6.3-astra" },
  testing: { instanceId: "claudeAgent", model: "claude-sonnet-5-5" },
  alternate: { instanceId: "codex", model: "gpt-6-astra" },
};

export function withStarterModels(document: WorkflowDocument): WorkflowDocument {
  const slots = Object.entries(document.modelSlots).map(([slot, binding]) => [
    slot,
    binding ?? starterModels[slot] ?? null,
  ]);
  return { ...document, modelSlots: Object.fromEntries(slots) };
}

async function seedBuiltIn(
  library: LibraryDeps,
  workflowId: string,
  name: string,
  document: WorkflowDocument,
) {
  const result = await installStarter(
    library,
    context,
    name,
    withStarterModels(document),
    workflowId,
  );
  if (!result.ok || !result.replayed) return result;
  return bindStarterModels(library, context, starterModels, workflowId);
}

async function seedSquad(env: CliEnv, library: LibraryDeps) {
  if (!env.squad) return {};
  try {
    const result = await seedBuiltIn(library, squadId, "Dev Squad", env.squad());
    return result.ok ? {} : { squadSkipped: result.reason };
  } catch (error) {
    return { squadSkipped: error instanceof Error ? error.message : "Unknown" };
  }
}

async function seedCommand(env: CliEnv) {
  return guarded(env, async (library) => {
    const result = await seedBuiltIn(library, starterId, "Full Team", env.starter());
    if (!result.ok) return changed(env, library, result);
    const squad = await seedSquad(env, library);
    const outcome = await changed(env, library, result);
    return { ...outcome, body: { ...(outcome.body as object), ...squad } };
  });
}

async function lifecycleCommand(env: CliEnv, args: Args) {
  const id = requireId(args.positional[0]);
  if (typeof id !== "string") return id;
  return guarded(env, async (library) => {
    const name = args.flags.name;
    if (args.command === "duplicate") {
      const claimed = checkedName(name);
      if (!claimed) return usage(nameRequired);
      return changed(env, library, await duplicateWorkflow(library, context, id, claimed));
    }
    if (args.command === "archive")
      return changed(env, library, await archiveWorkflow(library, context, id));
    if (args.command === "restore")
      return changed(env, library, await restoreWorkflow(library, context, id, checkedName(name)));
    const claimed = checkedName(name);
    if (!claimed) return usage(nameRequired);
    return changed(env, library, await renameWorkflow(library, context, id, claimed));
  });
}

async function publishCommand(env: CliEnv) {
  return guarded(env, async (library) => done({ published: await republish(env, library) }));
}

async function modelsCommand(env: CliEnv) {
  return guarded(env, async (library) => {
    const index = await library.store.read(context.projectId);
    const agents = index.entries.flatMap((entry) => {
      const stored = index.revisions.find(
        (r) => r.workflowId === entry.workflowId && r.revision === entry.currentRevision,
      );
      if (!stored) return [];
      return stored.document.roles.map((role) => ({
        orchestration: entry.workflowId,
        role: role.id,
        primary: role.model.primary,
        fallbacks: role.model.fallbacks,
      }));
    });
    const slots = index.entries.flatMap((entry) => {
      const stored = index.revisions.find(
        (r) => r.workflowId === entry.workflowId && r.revision === entry.currentRevision,
      );
      if (!stored) return [];
      return Object.entries(stored.document.modelSlots).map(([slot, binding]) => ({
        orchestration: entry.workflowId,
        slot,
        binding,
      }));
    });
    return done({ source: "library", agents, slots });
  });
}

export async function runLibraryCommand(argv: readonly string[], env: CliEnv): Promise<CliOutcome> {
  const args = parseArgs(argv);
  switch (args.command) {
    case "list":
      return listCommand(env);
    case "show":
      return showCommand(env, args);
    case "check":
      return checkCommand(env, args);
    case "propose":
      return proposeCommand(env, args);
    case "seed":
      return seedCommand(env);
    case "duplicate":
    case "archive":
    case "restore":
    case "rename":
      return lifecycleCommand(env, args);
    case "publish":
      return publishCommand(env);
    case "models":
      return modelsCommand(env);
    default:
      return usage("Unknown command");
  }
}
