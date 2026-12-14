import { createHash } from "node:crypto";
import type { Event, Run } from "../../domain/decisions.ts";
import { nextModel } from "../../domain/team.ts";
import { brief, list, type Bug, type Finding, type Memo, type schemas } from "./briefs.ts";
import type {
  AgentDone,
  Answer,
  Fields,
  Flow,
  Payload,
  Runtime,
  TeamDefinition,
} from "./runtime.ts";

export type Ctx = Readonly<{
  rt: Runtime;
  team: TeamDefinition;
  payload: Payload;
  run: Run;
  memo: Memo;
  returns: ReturnType<typeof schemas>;
  runId: string;
  commit: (root: string, ref: string) => string;
}>;
export type Produced = Event | Readonly<{ hold: string; final?: true; retry?: true }>;
type Inputs = readonly (readonly [string, string])[];

function approved(ctx: Ctx) {
  const note =
    "The user approved this requirements text through Orchestra's scope question (approval " +
    ctx.run.draft.slice(0, 8) +
    ", which is not a commit). Any status or approval wording inside the text is stale.";
  return note + "\n\n" + ctx.memo.requirements;
}

export function* resolved(ctx: Ctx, name: string, ref: string): Flow<string> {
  const { rt, payload } = ctx;
  const look = rt.Effect.sync(() => ctx.commit(payload.project, ref));
  return String(yield* rt.T3.step(name, { returns: rt.Schema.String }, look));
}

export function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

export function label(ctx: Ctx, step: string) {
  const visit = ctx.run.trace.filter((id) => id === step).length + 1;
  return step + "-" + visit + (ctx.memo.attempt > 1 ? "-try" + ctx.memo.attempt : "");
}

function capacity(reason: string) {
  if (/quota|usage limit/i.test(reason)) return "quota";
  return /rate.?limit|\b429\b|overloaded/i.test(reason) ? "rate-limit" : undefined;
}

function fresh(ctx: Ctx, role: string): Fields {
  const { project, runtimeMode } = ctx.payload;
  const title = "Orchestra · " + ctx.team.agents[role].name;
  return { project, title, ...(runtimeMode ? { runtimeMode } : {}) };
}

function* callAgent(ctx: Ctx, name: string, role: string, options: Fields): Flow<AgentDone> {
  const { T3 } = ctx.rt;
  const { models } = ctx.payload;
  const base = { timeout: ctx.team.limits.stepMinutes + " minutes", ...options };
  let slot = "thread" in options ? null : nextModel(ctx.team, role, []);
  if (slot === null) return yield* T3.agent(name, base);
  if (nextModel(ctx.team, role, [slot], "quota") === null)
    return yield* T3.agent(name, { ...base, model: models?.[slot] });
  const attempted: string[] = [];
  for (;;) {
    const attempt = attempted.length ? name + "-alt" + attempted.length : name;
    const tried = yield* T3.agent.try(attempt, { ...base, model: models?.[slot] });
    if (tried.outcome === "done") return tried;
    attempted.push(slot);
    slot = nextModel(ctx.team, role, attempted, capacity(tried.reason));
    if (slot === null) return yield* T3.stop(role + " failed: " + tried.reason);
  }
}

const detached =
  "The team works in a separate worktree, so your folder may be on another branch. Read the code at the commits named below with git show and git diff. Do not switch branches.";

function* consult(
  ctx: Ctx,
  role: string,
  step: string,
  spec: Readonly<{
    task: string;
    inputs: Inputs;
    returns: unknown;
    keep?: boolean;
    workspace?: Fields;
  }>,
): Flow<unknown> {
  const { memo, team } = ctx;
  const rejected: Inputs = memo.rejection
    ? [["Why your previous result was rejected", memo.rejection]]
    : [];
  const elsewhere = ctx.payload.baseRef && role !== "implementer" ? " " + detached : "";
  const thread = spec.keep ? memo.threads[role] : undefined;
  const target = thread ? { thread } : { ...fresh(ctx, role), ...spec.workspace };
  const done = yield* callAgent(ctx, label(ctx, step), role, {
    ...target,
    brief: brief(team, role, spec.task + elsewhere, [...spec.inputs, ...rejected]),
    returns: spec.returns,
  });
  if (spec.keep) memo.threads[role] = done.thread;
  return done.value;
}

const statusRule =
  " Write only the requirements. Leave out any status, approval or revision line: Orchestra asks the user for approval itself.";

export function* interview(ctx: Ctx): Flow<Produced> {
  const { memo, payload } = ctx;
  const first = !memo.requirements;
  if (first && payload.requirements?.trim()) memo.requirements = payload.requirements;
  else {
    const task = first
      ? "Draft the requirements for the request. You cannot talk to the user in this step, so list every decision only the user can make as an open question." +
        statusRule
      : "Revise the requirements using the user's feedback. Keep unchanged criteria and their numbers stable." +
        statusRule;
    const value = (yield* consult(ctx, "analyst", "interview", {
      task,
      keep: true,
      returns: ctx.returns.analyst,
      inputs: [
        ["Request", memo.request],
        ["Current requirements", memo.requirements],
        ["User feedback", memo.feedback],
      ],
    })) as { requirements: string; openQuestions: string[] };
    memo.requirements = value.requirements;
    memo.openQuestions = value.openQuestions;
  }
  return { step: "interview", minutes: 0, draft: digest(memo.requirements) };
}

export function* confirm(ctx: Ctx): Flow<Produced> {
  const { memo, rt } = ctx;
  const draft = digest(memo.requirements);
  const answer = yield* rt.T3.ask(label(ctx, "confirm"), {
    kind: "scope",
    title: "Approve Orchestra requirements " + draft.slice(0, 8) + "?",
    choices: [
      { value: "approve", description: "Plan and implement exactly this revision" },
      { value: "revise", description: "Send feedback to the analyst", requireReason: true },
      { value: "stop", description: "End this run without changes" },
    ],
    data: { revision: draft, requirements: memo.requirements, openQuestions: memo.openQuestions },
  });
  if (rt.Option.isNone(answer)) return { hold: "confirmation timed out", final: true };
  const { choice, reason } = (answer as Answer).value;
  if (choice !== "approve" && choice !== "revise")
    return { hold: "stopped by the user", final: true };
  memo.feedback = reason ?? "";
  return { step: "confirm", minutes: 0, draft, decision: choice };
}

function accepted(ctx: Ctx) {
  const ids = new Set(ctx.run.fixes);
  const issues = [...ctx.memo.findings, ...ctx.memo.bugs].filter((issue) => ids.has(issue.id));
  return list(issues);
}

export function* plan(ctx: Ctx): Flow<Produced> {
  const { memo, run } = ctx;
  const correcting = run.fixes.length > 0;
  const value = (yield* consult(ctx, "planner", "plan", {
    task: correcting
      ? "Plan a correction for exactly the accepted issue IDs. Read the code first. Do not change files."
      : "Plan the implementation of the approved requirements. Read the code first. Do not change files.",
    keep: true,
    returns: ctx.returns.planner,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Prior plan", memo.plan],
      ["Current commit", run.head || memo.base],
      ["Accepted issues to correct", correcting ? accepted(ctx) : ""],
    ],
  })) as { plan: string };
  memo.plan = value.plan;
  return { step: "plan", minutes: 0, ready: true };
}

const branchRule = (branch: string) =>
  "Work only on the git branch " +
  branch +
  ". Create it from the current commit if it does not exist. If tracked files have uncommitted changes you did not make, change nothing and report that blocker. Commit your work with a clear message. Never push. Report the full SHA of your new commit as head, and the branch.";

export function* implement(ctx: Ctx): Flow<Produced> {
  const { memo, payload, run } = ctx;
  const name = label(ctx, "implement");
  const branch = memo.branch || "orchestra/" + ctx.runId.slice(0, 12);
  const worktree = payload.baseRef
    ? { workspace: { type: "worktree", baseRef: payload.baseRef } }
    : undefined;
  const value = (yield* consult(ctx, "implementer", "implement", {
    task: "Implement the plan with tests. " + branchRule(branch),
    keep: true,
    workspace: worktree,
    returns: ctx.returns.implementer,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Plan", memo.plan],
      ["Previous head commit", run.head || memo.base],
      ["Accepted issues to correct", run.fixes.length ? accepted(ctx) : ""],
    ],
  })) as { head: string; branch: string; summary: string };
  const tip = yield* resolved(ctx, name + "-tip", "refs/heads/" + value.branch);
  if (!tip || tip !== value.head.toLowerCase())
    return { hold: "the reported commit is not the tip of branch " + value.branch, retry: true };
  if (tip === memo.base) return { hold: "no new commit" };
  memo.branch = value.branch;
  memo.summary = value.summary;
  return { step: "implement", minutes: 0, head: tip };
}

export function* review(ctx: Ctx): Flow<Produced> {
  const { memo, run } = ctx;
  const value = (yield* consult(ctx, "reviewer", "review", {
    task: "Review the change from base to head with git diff and git show. This is read-only: do not modify files, branches or commits. Give each finding a stable ID such as R1. Reuse the ID of a prior finding that is still unresolved, and number new ones after the highest prior ID.",
    returns: ctx.returns.reviewer,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Plan", memo.plan],
      ["Base commit", memo.base],
      ["Head commit", run.head],
      ["Implementer summary", memo.summary],
      ["Prior findings", list(memo.findings)],
    ],
  })) as { head: string; findings: Finding[] };
  const ids = value.findings.map((finding) => finding.id);
  if (new Set(ids).size !== ids.length) return { hold: "duplicate finding IDs", retry: true };
  memo.findings = value.findings;
  memo.reviewed = JSON.stringify({ head: value.head, findings: ids });
  return { step: "review", minutes: 0, head: value.head, findings: ids };
}

export function* score(ctx: Ctx): Flow<Produced> {
  const { memo, run, team } = ctx;
  if (!run.pending.length) return { step: "score", minutes: 0, head: run.head, decisions: [] };
  const value = (yield* consult(ctx, "staff", "score", {
    task:
      "Score every review finding from 0 to 10 for how necessary a fix is before release. A score above " +
      team.reviewFixAbove +
      " sends the finding back for correction. Decide every ID exactly once and give your reason. Read-only.",
    keep: true,
    returns: ctx.returns.score,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Head commit", run.head],
      ["Findings to score", list(memo.findings)],
      ["Earlier decisions", memo.history.join("\n")],
    ],
  })) as { head: string; decisions: { id: string; score: number; reason: string }[] };
  const invalid = value.decisions.some(
    (d) => !Number.isFinite(d.score) || d.score < 0 || d.score > 10,
  );
  if (invalid) return { hold: "score out of range", retry: true };
  memo.history.push(...value.decisions.map((d) => JSON.stringify({ gate: "review", ...d })));
  return { step: "score", minutes: 0, head: value.head, decisions: value.decisions };
}

type TesterResult = { head: string; passedCoverage: boolean; summary: string; bugs: Bug[] };

function testerCall(ctx: Ctx, tester: string) {
  const { memo, payload, run, team, rt } = ctx;
  const model = payload.models?.[team.agents[tester].model.primary];
  const worktree = payload.baseRef ? { workspace: { type: "worktree", baseRef: memo.branch } } : {};
  return rt.T3.agent(label(ctx, "test") + "-" + tester, {
    ...fresh(ctx, tester),
    ...worktree,
    ...(model ? { model } : {}),
    timeout: team.limits.stepMinutes + " minutes",
    returns: ctx.returns.tester,
    brief: brief(
      team,
      tester,
      "Test exactly the head commit. Do not modify tracked files, commit, switch branches or push. Give each defect a stable ID that starts with BUG-. When a required check cannot apply to this change, for example interface checks on a change with no user interface, record it as not applicable in your summary and count it as completed. Set passedCoverage to true when you completed every check that applies, even when you found defects, and to false only when a check that applies could not be run.",
      [
        ["Approved requirements", approved(ctx)],
        ["Plan", memo.plan],
        ["Head commit", run.head],
        ["Branch", memo.branch],
        ["Known bugs from earlier rounds", list(memo.bugs)],
      ],
    ),
  });
}

export function* test(ctx: Ctx, testers: readonly string[]): Flow<Produced> {
  const { memo, rt } = ctx;
  const calls = testers.map((tester) => testerCall(ctx, tester));
  const done = yield* rt.Effect.all(calls, { concurrency: testers.length });
  const results = done.map((d) => d.value as TesterResult);
  const blocked = testers.filter((_, i) => !results[i].passedCoverage);
  if (blocked.length) return { hold: "incomplete test coverage: " + blocked.join(", ") };
  const bugs = new Map<string, Bug>();
  for (const bug of results.flatMap((r) => r.bugs)) if (!bugs.has(bug.id)) bugs.set(bug.id, bug);
  memo.bugs = [...bugs.values()];
  memo.tested = list(
    results.map((r, i) => ({ tester: testers[i], head: r.head, summary: r.summary })),
  );
  const reports = results.map((r, i) => ({
    agent: testers[i],
    head: r.head,
    passedCoverage: true as const,
    bugs: r.bugs.map((bug) => bug.id),
  }));
  return { step: "test", minutes: 0, reports };
}

function* settleEvidence(ctx: Ctx, ids: readonly string[]): Flow<boolean | null> {
  const answer = yield* ctx.rt.T3.ask(label(ctx, "validate") + "-evidence", {
    kind: "evidence",
    title: "Bug evidence is inconclusive for " + ids.join(", ") + ". How should they be treated?",
    choices: [
      { value: "valid", description: "Treat them as real bugs and correct them" },
      { value: "invalid", description: "Treat them as not bugs and record that" },
      { value: "stop", description: "End this run" },
    ],
    data: { bugs: ctx.memo.bugs.filter((bug) => ids.includes(bug.id)) },
  });
  if (ctx.rt.Option.isNone(answer)) return null;
  const { choice } = (answer as Answer).value;
  if (choice !== "valid" && choice !== "invalid") return null;
  return choice === "valid";
}

export function* validate(ctx: Ctx): Flow<Produced> {
  const { memo, run } = ctx;
  if (!run.pending.length) return { step: "validate", minutes: 0, head: run.head, decisions: [] };
  const value = (yield* consult(ctx, "staff", "validate", {
    task: "Decide for every distinct bug ID whether it is a valid defect against the approved requirements. Use inconclusive only when the evidence cannot settle it. A valid bug has no severity exemption. Decide every ID exactly once. Read-only.",
    keep: true,
    returns: ctx.returns.validate,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Head commit", run.head],
      ["Bugs to decide", list(memo.bugs)],
      ["Earlier decisions", memo.history.join("\n")],
    ],
  })) as { head: string; decisions: { id: string; verdict: string; rationale: string }[] };
  const open = value.decisions.filter((d) => d.verdict === "inconclusive").map((d) => d.id);
  const ruling = open.length ? yield* settleEvidence(ctx, open) : false;
  if (ruling === null) return { hold: "bug evidence unresolved: " + open.join(", "), final: true };
  memo.history.push(...value.decisions.map((d) => JSON.stringify({ gate: "qa", ...d })));
  const decisions = value.decisions.map((d) => ({
    id: d.id,
    valid: d.verdict === "inconclusive" ? ruling : d.verdict === "valid",
  }));
  return { step: "validate", minutes: 0, head: value.head, decisions };
}

export function* report(ctx: Ctx): Flow<Produced> {
  const { memo, run } = ctx;
  const value = (yield* consult(ctx, "reporter", "report", {
    task: "Write the final report for the user in Markdown. Read-only: do not change files.",
    returns: ctx.returns.reporter,
    inputs: [
      ["Request", memo.request],
      ["Approved requirements", approved(ctx)],
      ["Final plan", memo.plan],
      [
        "Branch and commits",
        JSON.stringify({ branch: memo.branch, base: memo.base, head: run.head }),
      ],
      ["Latest review", memo.reviewed],
      ["Tester reports for the final commit", memo.tested],
      ["Review and bug decisions", memo.history.join("\n")],
      ["Correction rounds", JSON.stringify({ review: run.reviews, bugs: run.bugs })],
    ],
  })) as { report: string };
  memo.report = value.report;
  return { step: "report", minutes: 0, head: run.head, published: true };
}
