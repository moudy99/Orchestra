import { sha256 } from "../artifacts/store.ts";
import { advance, startRun, type Advance, type GraphRun } from "../../domain/graph-run.ts";
import { indexGraph, policyOf, type Graph } from "../../domain/graph.ts";
import { freezeRevision, type FrozenRevision } from "../../domain/revision.ts";
import type { StoredRevision } from "../../application/library.ts";
import type { Flow, Host, Runtime } from "./runtime.ts";
import { ticketSchema } from "./briefs.ts";
import { digest as digestOf } from "./kinds/common.ts";
import { change } from "./kinds/change.ts";
import {
  Held,
  fromApp,
  isOutcome,
  label,
  correctionRounds,
  newMemo,
  permission,
  stopped,
  tick,
  type Handler,
  type KindCtx,
  type OrchestraPayload,
  type Produced,
  type Report,
  type RunMemo,
} from "./kinds/common.ts";
import { design } from "./kinds/design.ts";
import { human } from "./kinds/human.ts";
import { inspect } from "./kinds/inspect.ts";
import { requirements } from "./kinds/requirements.ts";
import { score } from "./kinds/score.ts";
import { summarize } from "./kinds/summarize.ts";
import { task } from "./kinds/task.ts";
import { tests } from "./kinds/tests.ts";
import { validate } from "./kinds/validate.ts";

export const workflowName = "orchestra";
export const workflowVersion = 1;

export type OrchestraHost = Host &
  Readonly<{ library: (id: string, revision: number) => StoredRevision | undefined }>;

const handlers: Readonly<Record<string, Handler>> = {
  requirements,
  human,
  design,
  change,
  inspect,
  "score-review": score,
  "parallel-tests": tests,
  "validate-bugs": validate,
  summarize,
  task,
};

const retryable = new Set([
  "stale head",
  "no new commit",
  "stale review",
  "stale report",
  "stale or incomplete decisions",
  "missing, duplicate or stale tests",
]);
const exhausted = new Set(["correction limit", "issue limit"]);
const maxAttempts = 5;

type State = Readonly<{
  rt: Runtime;
  graph: Graph;
  revision: FrozenRevision;
  assets: Readonly<Record<string, string>>;
  payload: OrchestraPayload;
  memo: RunMemo;
  host: OrchestraHost;
  runId: string;
}>;

function context(state: State, run: GraphRun): KindCtx {
  return {
    rt: state.rt,
    revision: state.revision,
    graph: state.graph,
    assets: state.assets,
    payload: state.payload,
    run,
    memo: state.memo,
    host: state.host,
    runId: state.runId,
  };
}

function describe(state: State, run: GraphRun, node: string, reason: string, verb = "Stopped") {
  const open = run.pending.length ? " Open issues: " + run.pending.join(", ") + "." : "";
  const branch = state.memo.branch ? " Branch " + state.memo.branch + "." : "";
  const head = run.base && run.head ? " Head " + run.head + "." : "";
  return verb + " at " + node + ": " + reason + "." + open + branch + head;
}

function* attempt(state: State, run: GraphRun, node: string): Flow<Produced> {
  const handler = handlers[state.revision.nodes[node].kind];
  try {
    return yield* handler(context(state, run), node);
  } catch (error) {
    if (error instanceof Held) return { hold: error.message };
    throw error;
  }
}

function* resumed(state: State, run: GraphRun, node: string, reason: string): Flow<boolean> {
  const { rt } = state;
  const answer = yield* rt.T3.ask(label(context(state, run), node) + "-paused", {
    kind: "paused",
    title: describe(state, run, node, reason, "Paused"),
    choices: [
      { value: "retry", description: "Run this step again" },
      {
        value: "stop",
        description: run.base
          ? "End this run and keep the branch as it is"
          : "End this run and keep the files as they are",
      },
    ],
    data: { step: node, reason, branch: state.memo.branch, head: run.head },
  });
  yield* tick(context(state, run), label(context(state, run), node) + "-resumed", false);
  if (rt.Option.isNone(answer) || !fromApp(answer)) return false;
  return (answer as { value: { choice: string } }).value.choice === "retry";
}

function restore(memo: RunMemo, before: RunMemo) {
  memo.reports = before.reports;
  memo.history = before.history;
  memo.branch = before.branch;
  memo.feedback = before.feedback;
  memo.rejection = before.rejection;
  memo.openQuestions = before.openQuestions;
  memo.requirements = before.requirements;
  memo.discovery = before.discovery;
  memo.approval = before.approval;
  memo.corrections = before.corrections;
}

type Retry = Readonly<{ retry: string; automatic: boolean }>;

function verdict(state: State, run: GraphRun, produced: Produced, spent: number): Advance | Retry {
  const first = state.memo.attempt === 1;
  if (isOutcome(produced)) {
    const moved = advance(state.graph, run, { ...produced, elapsed: spent });
    if (moved.kind !== "hold" || !retryable.has(moved.reason)) return moved;
    return { retry: moved.reason, automatic: first };
  }
  const reason = produced.hold;
  if (exhausted.has(reason) || produced.final === true) return { kind: "hold", reason };
  return { retry: reason, automatic: first && (retryable.has(reason) || produced.retry === true) };
}

function limitOf(state: State, run: GraphRun, spent: number) {
  if (run.elapsed + spent >= state.revision.limits.runMinutes) return "run time limit";
  return state.memo.attempt >= maxAttempts ? "retry limit" : "";
}

function* settle(state: State, run: GraphRun, node: string): Flow<Advance> {
  const { memo, revision } = state;
  const counted = revision.nodes[node].assignments.length > 0;
  let spent = 0;
  for (memo.attempt = 1; ; memo.attempt++) {
    const before = { ...memo, reports: { ...memo.reports }, history: [...memo.history] };
    const produced = yield* attempt(state, run, node);
    spent += yield* tick(context(state, run), label(context(state, run), node) + "-clock", counted);
    const next = verdict(state, run, produced, spent);
    if (!("retry" in next)) return next;
    const limit = limitOf(state, run, spent);
    if (limit) return { kind: "hold", reason: next.retry + "; " + limit };
    const writer =
      state.rt.confirmWriterRetry && permission(context(state, run), node) === "edit-and-commit";
    if ((!next.automatic || writer) && !(yield* resumed(state, run, node, next.retry)))
      return { kind: "hold", reason: next.retry };
    restore(memo, before);
    memo.rejection = next.retry;
  }
}

function* drive(state: State, base: string): Flow<unknown> {
  let run = startRun(state.revision.entry, base);
  for (;;) {
    if (run.elapsed >= state.revision.limits.runMinutes)
      return yield* state.rt.T3.stop(describe(state, run, run.node, "run time limit"));
    const node = run.node;
    const policy = policyOf(state.revision.nodes[node].kind);
    if (!policy || !Object.hasOwn(handlers, state.revision.nodes[node].kind))
      return yield* state.rt.T3.stop("Unknown step " + node);
    const settled = yield* settle(state, run, node);
    if (settled.kind === "hold")
      return yield* state.rt.T3.stop(describe(state, run, node, settled.reason));
    run = settled.run;
    const record = { node, outcome: run.node, head: run.head, counters: run.counters };
    yield* state.rt.T3.step(
      "n-" + node + "-" + run.visits + "-done",
      { returns: state.rt.Schema.String },
      state.rt.Effect.sync(() => JSON.stringify(record)),
    );
    if (settled.kind === "final") {
      if (settled.status === "stopped")
        return yield* state.rt.T3.stop(describe(state, settled.run, node, settled.reason));
      return result(state, settled);
    }
  }
}

function* underGit(state: State): Flow<boolean> {
  const { rt, host, payload } = state;
  const look = rt.Effect.sync(() => host.repository?.(payload.project) ?? true);
  return (yield* rt.T3.step("repository", { returns: rt.Schema.Boolean }, look)) === true;
}

function result(state: State, final: Extract<Advance, { kind: "final" }>) {
  return {
    status: final.status,
    orchestration: { id: state.payload.orchestration, revision: state.payload.revision },
    branch: state.memo.branch,
    base: final.run.base,
    head: final.run.base ? final.run.head : "",
    commits: final.run.base ? final.run.commits : [],
    counters: final.run.counters,
    fixes: correctionRounds(final.run, state.memo),
    minutes: Math.round(final.run.elapsed),
    report: finalReport(state),
  };
}

function finalReport(state: State) {
  const summaries = Object.keys(state.revision.nodes).filter(
    (id) => state.revision.nodes[id].kind === "summarize",
  );
  const last = summaries.at(-1);
  const report = last ? (state.memo.reports[last] as Report | undefined) : undefined;
  return report?.report;
}

function assetIndex(document: { assets: readonly { text: string }[] }) {
  return Object.fromEntries(document.assets.map((asset) => [sha256(asset.text), asset.text]));
}

function payloadSchema({ Schema }: Runtime) {
  const text = Schema.String;
  const option = Schema.Struct({ id: text, value: text });
  const model = Schema.Struct({
    instanceId: text,
    model: text,
    options: Schema.optional(Schema.Array(option)),
  });
  return Schema.Struct({
    project: text,
    request: text,
    requirements: Schema.optional(text),
    baseRef: Schema.optional(text),
    runtimeMode: Schema.optional(
      Schema.Literals(["full-access", "auto", "auto-accept-edits", "approval-required"]),
    ),
    models: Schema.optional(Schema.Record(text, model)),
    orchestration: text,
    revision: Schema.Number,
    threadId: Schema.optional(text),
    environmentId: Schema.optional(text),
    requestSha256: text,
  });
}

function firstLine(text: string) {
  return text.split("\n")[0].slice(0, 80);
}

const requestLimit = 128 * 1024;

function* intake(rt: Runtime, host: OrchestraHost, ticket: string) {
  const load = rt.Effect.sync(() => host.read(ticket));
  const loaded = (yield* rt.T3.step(
    "intake",
    { returns: payloadSchema(rt) },
    load,
  )) as OrchestraPayload;
  if (Buffer.byteLength(loaded.request, "utf8") > requestLimit)
    return { loaded, stored: "", refused: "the request is larger than 128 KiB" };
  if (digestOf(loaded.request) !== loaded.requestSha256.toLowerCase())
    return { loaded, stored: "", refused: "the request does not match its hash" };
  const stored = yield* rt.T3.step(
    "library",
    { returns: rt.Schema.String },
    rt.Effect.sync(() => {
      const found = host.library(loaded.orchestration, loaded.revision);
      return found ? JSON.stringify(found) : "";
    }),
  );
  return { loaded, stored: String(stored), refused: "" };
}

export function defineOrchestra(rt: Runtime, host: OrchestraHost) {
  return rt.T3.workflow(
    workflowName,
    {
      version: workflowVersion,
      payload: ticketSchema(rt),
      asks: {
        scope: "Open questions",
        evidence: "Bug evidence",
        paused: "Paused run",
      },
    },
    rt.Effect.fn(function* ({ ticket }, info) {
      const { loaded, stored, refused } = yield* intake(rt, host, ticket);
      if (refused) return yield* rt.T3.stop(refused);
      if (!stored) return yield* rt.T3.stop("orchestration not found");
      const record = JSON.parse(stored) as StoredRevision;
      const frozen = freezeRevision(record.document, sha256);
      if (!frozen.ok || frozen.revision.executionDigest !== record.executionDigest)
        return yield* rt.T3.stop("orchestration revision is damaged");
      const name = record.name;
      yield* rt.T3.title("Orchestra · " + name + " · " + firstLine(loaded.request));
      if (rt.T3.tags)
        yield* rt.T3.tags([
          "orchestra",
          "orch:" + loaded.orchestration,
          "rev:" + loaded.revision,
          "ticket:" + ticket,
        ]);
      if (rt.T3.subject && loaded.threadId) yield* rt.T3.subject({ threadId: loaded.threadId });
      const memo = newMemo(loaded.request);
      const state: State = {
        rt,
        graph: indexGraph(frozen.revision),
        revision: frozen.revision,
        assets: assetIndex(record.document),
        payload: loaded,
        memo,
        host,
        runId: info.id,
      };
      const base = String(
        yield* rt.T3.step(
          "base",
          { returns: rt.Schema.String },
          rt.Effect.sync(() => host.commit(loaded.project, loaded.baseRef ?? "HEAD")),
        ),
      );
      if (!base && (loaded.baseRef || (yield* underGit(state))))
        return yield* rt.T3.stop(
          "The project has no commit to start from. Make a first commit, or check that Git can read this repository.",
        );
      yield* tick(context(state, startRun(frozen.revision.entry, base)), "started", false);
      return yield* drive(state, base);
    }),
  );
}

export { stopped };
