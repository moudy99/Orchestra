import { createHash } from "node:crypto";
import { coverage, type Event, type Run } from "../../domain/decisions.ts";
import { nextModel } from "../../domain/team.ts";
import { brief, list, type Bug, type Finding, type Memo, type schemas } from "./briefs.ts";
import type {
  AgentTried,
  Answer,
  Fields,
  Flow,
  Host,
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
  host: Host;
}>;
export type Produced = Event | Readonly<{ hold: string; final?: true; retry?: true }>;
type Inputs = readonly (readonly [string, string])[];

export class Held extends Error {}

function approved(ctx: Ctx) {
  const note =
    "The user approved this requirements text through Orchestra's scope question (approval " +
    ctx.run.draft.slice(0, 8) +
    ", which is not a commit). Any status or approval wording inside the text is stale.";
  return note + "\n\n" + ctx.memo.requirements;
}

export function* resolved(ctx: Ctx, name: string, ref: string): Flow<string> {
  const { rt, payload, host } = ctx;
  const look = rt.Effect.sync(() => host.commit(payload.project, ref));
  return String(yield* rt.T3.step(name, { returns: rt.Schema.String }, look));
}

function* descends(ctx: Ctx, name: string, ref: string): Flow<boolean> {
  const { rt, payload, host, memo } = ctx;
  const look = rt.Effect.sync(() => host.contains(payload.project, memo.base, ref));
  return (yield* rt.T3.step(name, { returns: rt.Schema.Boolean }, look)) === true;
}

export function* tick(ctx: Ctx, name: string, counted: boolean): Flow<number> {
  const { rt, memo, host, run } = ctx;
  const read = rt.Effect.sync(() => host.now());
  const at = Number(yield* rt.T3.step(name, { returns: rt.Schema.Number }, read));
  const minutes = counted ? Math.max(0, at - memo.clock) / 60_000 : 0;
  memo.clock = at;
  run.elapsed += minutes;
  return minutes;
}

export function fromApp(answer: unknown) {
  return Boolean((answer as Answer).value.answeredBySession);
}

export function runBranch(ctx: Ctx) {
  return ctx.memo.branch || "orchestra/" + ctx.runId.slice(0, 12);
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

function writes(ctx: Ctx, role: string) {
  return ctx.team.agents[role].permissions === "edit-and-commit";
}

function fresh(ctx: Ctx, role: string): Fields {
  const { project, runtimeMode } = ctx.payload;
  const { name, permissions } = ctx.team.agents[role];
  const elevated = runtimeMode !== undefined && permissions !== "read-only";
  return { project, title: "Orchestra · " + name, ...(elevated ? { runtimeMode } : {}) };
}

function primary(ctx: Ctx, role: string, options: Fields) {
  return "thread" in options ? null : nextModel(ctx.team, role, []);
}

function launch(ctx: Ctx, options: Fields, slot: string | null): Fields {
  const model = slot === null ? undefined : ctx.payload.models?.[slot];
  const timeout = ctx.team.limits.stepMinutes + " minutes";
  return { timeout, ...options, ...(model ? { model } : {}) };
}

type Call = Readonly<{ name: string; role: string; options: Fields }>;

function* callAgent(ctx: Ctx, call: Call, first?: AgentTried): Flow<AgentTried> {
  const { name, role, options } = call;
  const attempt = ctx.rt.T3.agent.try;
  const attempted: string[] = [];
  let slot = primary(ctx, role, options);
  let tried = first ?? (yield* attempt(name, launch(ctx, options, slot)));
  while (tried.outcome === "failed" && slot !== null && !writes(ctx, role)) {
    attempted.push(slot);
    slot = nextModel(ctx.team, role, attempted, capacity(tried.reason));
    if (slot === null) break;
    tried = yield* attempt(name + "-alt" + attempted.length, launch(ctx, options, slot));
  }
  return tried;
}

const detached =
  "The team works in a separate worktree, so your folder may be on another branch. Read the code at the commits named below with git show and git diff. Do not switch branches.";

function rejected(memo: Memo): Inputs {
  return memo.rejection ? [["Why your previous result was rejected", memo.rejection]] : [];
}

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
  const elsewhere = ctx.payload.baseRef && role !== "implementer" ? " " + detached : "";
  const thread = spec.keep ? memo.threads[role] : undefined;
  const target = thread ? { thread } : { ...fresh(ctx, role), ...spec.workspace };
  const options = {
    ...target,
    brief: brief(team, role, spec.task + elsewhere, [...spec.inputs, ...rejected(memo)]),
    returns: spec.returns,
  };
  const tried = yield* callAgent(ctx, { name: label(ctx, step), role, options });
  if (tried.outcome === "failed") {
    if (writes(ctx, role) && tried.thread) memo.threads[role] = tried.thread;
    throw new Held(role + " failed: " + tried.reason);
  }
  if (spec.keep) memo.threads[role] = tried.thread;
  return tried.value;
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
      : "Revise the requirements using the user's feedback. Keep unchanged criteria and their numbers stable. Drop every open question the feedback answers, and keep one only when the work cannot start without that decision." +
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
    if (!value.requirements.trim())
      return { hold: "the analyst returned no requirements", retry: true };
    memo.requirements = value.requirements;
    memo.openQuestions = value.openQuestions;
  }
  return { step: "interview", minutes: 0, draft: digest(memo.requirements) };
}

function scopeBody(memo: Memo) {
  const open = memo.openQuestions.map((question) => "- " + question).join("\n");
  return memo.requirements + (open ? "\n\n## Open questions\n\n" + open : "");
}

export function* confirm(ctx: Ctx): Flow<Produced> {
  const { memo, rt } = ctx;
  const draft = digest(memo.requirements);
  const open = memo.openQuestions.length > 0;
  const approve = { value: "approve", description: "Plan and implement exactly this revision" };
  const revise = open
    ? "Answer the open questions for the analyst"
    : "Send feedback to the analyst";
  const answer = yield* rt.T3.ask(label(ctx, "confirm") + "-" + draft.slice(0, 8), {
    kind: "scope",
    title: open
      ? "Orchestra requirements " + draft.slice(0, 8) + " need your decisions before approval"
      : "Approve Orchestra requirements " + draft.slice(0, 8) + "?",
    choices: [
      ...(open ? [] : [approve]),
      { value: "revise", description: revise, requireReason: true },
      { value: "stop", description: "End this run without changes" },
    ],
    data: { body: scopeBody(memo), revision: draft },
  });
  if (rt.Option.isNone(answer)) return { hold: "confirmation timed out", final: true };
  const { choice, reason } = (answer as Answer).value;
  if (choice !== "approve" && choice !== "revise")
    return { hold: "stopped by the user", final: true };
  if (choice === "approve" && open)
    return { hold: "the open questions must be answered before approval" };
  if (choice === "approve" && !fromApp(answer))
    return { hold: "approval must be given by the user in the T3 Code app" };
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
  ". Create it from the current commit if it does not exist. If the branch already has commits from an earlier attempt, continue from them. If tracked files have uncommitted changes you did not make, change nothing and report that blocker. Commit your work with a clear message. Never push. Report the full SHA of your new commit as head, and the branch.";

function* verified(ctx: Ctx, name: string, branch: string, head: string): Flow<string | Produced> {
  const { memo } = ctx;
  const tip = yield* resolved(ctx, name + "-tip", "refs/heads/" + branch);
  if (!tip || tip !== head.toLowerCase())
    return { hold: "the reported commit is not the tip of branch " + branch, retry: true };
  if (tip === memo.base) return { hold: "no new commit" };
  if (!(yield* descends(ctx, name + "-base", tip)))
    return { hold: "branch " + branch + " does not contain the starting commit", retry: true };
  return tip;
}

export function* implement(ctx: Ctx): Flow<Produced> {
  const { memo, payload, run } = ctx;
  const name = label(ctx, "implement");
  const branch = runBranch(ctx);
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
  if (value.branch !== branch)
    return { hold: "the implementer did not work on branch " + branch, retry: true };
  const tip = yield* verified(ctx, name, branch, value.head);
  if (typeof tip !== "string") return tip;
  memo.branch = branch;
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

const testerTask =
  "Test exactly the head commit. Do not modify tracked files, commit, switch branches or push. Give each new defect a stable ID that starts with BUG-, and reuse the exact ID of a known bug that is still present. When a required check cannot apply to this change, for example interface checks on a change with no user interface, record it as not applicable in your summary and count it as completed. Set passedCoverage to true when you completed every check that applies, even when you found defects, and to false only when a check that applies could not be run.";

function testerCall(ctx: Ctx, tester: string): Call {
  const { memo, payload, run, team } = ctx;
  const worktree = payload.baseRef ? { workspace: { type: "worktree", baseRef: memo.branch } } : {};
  const inputs: Inputs = [
    ["Approved requirements", approved(ctx)],
    ["Plan", memo.plan],
    ["Head commit", run.head],
    ["Branch", memo.branch],
    ["Known bugs from earlier rounds", list(memo.bugs)],
    ...rejected(memo),
  ];
  const options = {
    ...fresh(ctx, tester),
    ...worktree,
    returns: ctx.returns.tester,
    brief: brief(team, tester, testerTask, inputs),
  };
  return { name: label(ctx, "test") + "-" + tester, role: tester, options };
}

function* runTesters(ctx: Ctx, testers: readonly string[]): Flow<TesterResult[]> {
  const { rt } = ctx;
  const calls = testers.map((tester) => testerCall(ctx, tester));
  const starts = calls.map(({ name, role, options }) =>
    rt.T3.agent.try(name, launch(ctx, options, primary(ctx, role, options))),
  );
  const first = yield* rt.Effect.all(starts, { concurrency: calls.length });
  const results: TesterResult[] = [];
  for (const [index, call] of calls.entries()) {
    const tried = yield* callAgent(ctx, call, first[index]);
    if (tried.outcome === "failed") throw new Held(call.role + " failed: " + tried.reason);
    results.push(tried.value as TesterResult);
  }
  return results;
}

function owned(known: ReadonlySet<string>, tester: string, bug: Bug): Bug {
  const mine = known.has(bug.id) || bug.id.startsWith(tester + ":");
  return mine ? bug : { ...bug, id: tester + ":" + bug.id };
}

export function* test(ctx: Ctx, testers: readonly string[]): Flow<Produced> {
  const { memo } = ctx;
  const results = yield* runTesters(ctx, testers);
  const blocked = testers.filter((_, i) => !results[i].passedCoverage);
  if (blocked.length)
    return { hold: "incomplete test coverage: " + blocked.join(", "), retry: true };
  const repeated = testers.filter((_, i) => {
    const ids = results[i].bugs.map((bug) => bug.id);
    return new Set(ids).size !== ids.length;
  });
  if (repeated.length)
    return { hold: "duplicate bug IDs from " + repeated.join(", "), retry: true };
  const known = new Set(memo.bugs.map((bug) => bug.id));
  const found = results.map((r, i) => r.bugs.map((bug) => owned(known, testers[i], bug)));
  const bugs = new Map<string, Bug>();
  for (const bug of found.flat()) if (!bugs.has(bug.id)) bugs.set(bug.id, bug);
  memo.bugs = [...bugs.values()];
  memo.tested = list(
    results.map((r, i) => ({ tester: testers[i], head: r.head, summary: r.summary })),
  );
  const reports = results.map((r, i) => ({
    agent: testers[i],
    head: r.head,
    passedCoverage: true as const,
    bugs: found[i].map((bug) => bug.id),
  }));
  return { step: "test", minutes: 0, reports };
}

function evidenceBody(bugs: readonly Bug[]) {
  const parts = bugs.map(
    (bug) =>
      "### " + bug.id + " · " + bug.title + "\n\n" + bug.reproduction + "\n\n" + bug.evidence,
  );
  return parts.join("\n\n");
}

function* settleEvidence(ctx: Ctx, ids: readonly string[]): Flow<boolean | null | Produced> {
  const name = label(ctx, "validate");
  yield* tick(ctx, name + "-decided", true);
  const answer = yield* ctx.rt.T3.ask(name + "-evidence", {
    kind: "evidence",
    title: "Bug evidence is inconclusive for " + ids.join(", ") + ". How should they be treated?",
    choices: [
      { value: "valid", description: "Treat them as real bugs and correct them" },
      { value: "invalid", description: "Treat them as not bugs and record that" },
      { value: "stop", description: "End this run" },
    ],
    data: { body: evidenceBody(ctx.memo.bugs.filter((bug) => ids.includes(bug.id))) },
  });
  yield* tick(ctx, name + "-ruled", false);
  if (ctx.rt.Option.isNone(answer)) return null;
  const { choice } = (answer as Answer).value;
  if (choice !== "valid" && choice !== "invalid") return null;
  if (!fromApp(answer)) return { hold: "the ruling must be given by the user in the T3 Code app" };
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
  const gaps = coverage(
    run.pending,
    value.decisions.map((d) => d.id),
  );
  const complete = gaps.missing.length + gaps.duplicate.length + gaps.unexpected.length === 0;
  if (value.head !== run.head || !complete) return { hold: "stale or incomplete decisions" };
  const open = value.decisions.filter((d) => d.verdict === "inconclusive").map((d) => d.id);
  const ruling = open.length ? yield* settleEvidence(ctx, open) : false;
  if (ruling === null) return { hold: "bug evidence unresolved: " + open.join(", "), final: true };
  if (typeof ruling === "object") return ruling;
  const ruled = ruling ? "valid" : "invalid";
  const decisions = value.decisions.map((d) => ({
    ...d,
    ...(d.verdict === "inconclusive" ? { userRuling: ruled } : {}),
    valid: d.verdict === "inconclusive" ? ruling : d.verdict === "valid",
  }));
  memo.history.push(...decisions.map((d) => JSON.stringify({ gate: "qa", ...d })));
  return { step: "validate", minutes: 0, head: value.head, decisions };
}

export function* report(ctx: Ctx): Flow<Produced> {
  const { memo, run } = ctx;
  const tip = yield* resolved(ctx, label(ctx, "report") + "-tip", "refs/heads/" + memo.branch);
  if (tip !== run.head) return { hold: "branch " + memo.branch + " moved after it was tested" };
  const value = (yield* consult(ctx, "reporter", "report", {
    task: "Write the final report for the user in Markdown. Report the head commit it describes as head. Read-only: do not change files.",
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
  })) as { head: string; report: string };
  memo.report = value.report;
  return { step: "report", minutes: 0, head: value.head, published: true };
}
