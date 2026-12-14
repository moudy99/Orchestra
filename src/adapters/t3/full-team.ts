import { decide, newRun } from "../../domain/decisions.ts";
import { validateTeam } from "../../domain/team.ts";
import { newMemo, requestSchema, schemas, ticketSchema } from "./briefs.ts";
import type { Answer, Flow, Payload, Runtime, TeamDefinition } from "./runtime.ts";
import {
  confirm,
  implement,
  interview,
  plan,
  report,
  review,
  score,
  test,
  validate,
  label,
  resolved,
  type Ctx,
  type Produced,
} from "./stages.ts";

export const workflowName = "orchestra-full-team";
export const workflowVersion = 1;

type Stage = (ctx: Ctx, agents: readonly string[]) => Flow<Produced>;
type Step = TeamDefinition["steps"][number];

const stages: Readonly<Record<string, Stage>> = {
  interview,
  confirm,
  plan,
  implement,
  review,
  score,
  test,
  validate,
  report,
};
const retryable = new Set([
  "no new commit",
  "stale review",
  "stale report",
  "stale or incomplete decisions",
  "missing, duplicate or stale tests",
]);
const exhausted = new Set(["correction limit", "issue limit"]);

function describe(ctx: Ctx, step: Step, reason: string, state = "Stopped") {
  const { run } = ctx;
  const open = run.fixes.length ? " Open issues: " + run.fixes.join(", ") + "." : "";
  const head = run.head ? " Head " + run.head + "." : "";
  return state + " at " + step.id + ": " + reason + "." + open + head;
}

function* resumed(ctx: Ctx, step: Step, reason: string): Flow<boolean> {
  const { rt, memo } = ctx;
  const answer = yield* rt.T3.ask(label(ctx, step.id) + "-paused", {
    kind: "paused",
    title: describe(ctx, step, reason, "Paused"),
    choices: [
      { value: "retry", description: "Run this step again with the reason attached" },
      { value: "stop", description: "End this run and keep the branch as it is" },
    ],
    data: { step: step.id, reason, branch: memo.branch, head: ctx.run.head },
  });
  return !rt.Option.isNone(answer) && (answer as Answer).value.choice === "retry";
}

function* settle(ctx: Ctx, step: Step): Flow<string> {
  const { memo, run, team } = ctx;
  for (memo.attempt = 1; ; memo.attempt++) {
    const produced = yield* stages[step.id](ctx, step.agents);
    const held = "hold" in produced;
    const decision = held ? { pause: produced.hold } : decide(run, produced, team, step.agents);
    if ("outcome" in decision) {
      memo.rejection = "";
      memo.attempt = 1;
      return decision.outcome;
    }
    const reason = decision.pause;
    const final = exhausted.has(reason) || (held && produced.final);
    const automatic = memo.attempt === 1 && (retryable.has(reason) || (held && produced.retry));
    if (final || !(automatic || (yield* resumed(ctx, step, reason))))
      return yield* ctx.rt.T3.stop(describe(ctx, step, reason));
    memo.rejection = reason;
  }
}

function* drive(ctx: Ctx): Flow<unknown> {
  const { memo, run, team } = ctx;
  while (run.current !== "completed") {
    const step = team.steps.find((s) => s.id === run.current);
    if (!step || !Object.hasOwn(stages, step.id))
      return yield* ctx.rt.T3.stop("Unknown step " + run.current);
    if (run.trace.length >= team.limits.maxSteps)
      return yield* ctx.rt.T3.stop(describe(ctx, step, "step limit"));
    const outcome = yield* settle(ctx, step);
    run.trace.push(step.id);
    run.current = step.next[outcome];
  }
  return {
    branch: memo.branch,
    base: memo.base,
    head: run.head,
    reviewCorrections: run.reviews,
    bugCorrections: run.bugs,
    steps: run.trace.length,
    report: memo.report,
  };
}

function bind(team: TeamDefinition, payload: Payload): TeamDefinition {
  const slots = Object.keys(team.modelSlots).map((slot) => {
    const model = payload.models?.[slot];
    return [slot, model ? { provider: model.instanceId, model: model.model } : null];
  });
  return { ...team, modelSlots: Object.fromEntries(slots) };
}

export type Host = Readonly<{
  read: (ticket: string) => unknown;
  commit: (root: string, ref: string) => string;
}>;

export function defineFullTeam(rt: Runtime, team: TeamDefinition, host: Host) {
  validateTeam(team);
  const returns = schemas(rt);
  const options = {
    version: workflowVersion,
    payload: ticketSchema(rt),
    asks: { scope: "Scope approval", evidence: "Bug evidence", paused: "Paused run" },
  };
  return rt.T3.workflow(
    workflowName,
    options,
    rt.Effect.fn(function* ({ ticket }, info) {
      const load = rt.Effect.sync(() => host.read(ticket));
      const loaded = yield* rt.T3.step("intake", { returns: requestSchema(rt) }, load);
      const payload = loaded as Payload;
      yield* rt.T3.title("Orchestra · " + payload.request.slice(0, 120));
      const run = newRun(team.entry);
      const memo = newMemo(payload.request);
      const { commit } = host;
      const bound = bind(team, payload);
      const ctx = { rt, team: bound, payload, run, memo, returns, runId: info.id, commit };
      memo.base = yield* resolved(ctx, "base", payload.baseRef ?? "HEAD");
      if (!memo.base) return yield* rt.T3.stop("The project has no commit to start from.");
      return yield* drive(ctx);
    }),
  );
}
