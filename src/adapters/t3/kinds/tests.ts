import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  agentOptions,
  assignmentBrief,
  callAgent,
  Held,
  label,
  firstSlot,
  headInput,
  launched,
  owned,
  roleOf,
  type KindCtx,
  type Produced,
} from "./common.ts";

type Bug = { id: string; title: string; reproduction: string; evidence: string };
type TesterResult = { head: string; passedCoverage: boolean; summary: string; bugs: Bug[] };

const pinned =
  "Test exactly the head commit. Do not modify tracked files, commit, switch branches or push.";
const unpinned = "Test the project folder as it is now. Do not modify the project's files.";
const testerTask =
  " Give each new defect a stable ID that starts with BUG-, and reuse the exact ID of a known bug that is still present. When a required check cannot apply to this change, for example interface checks on a change with no user interface, record it as not applicable in your summary and count it as completed. Set passedCoverage to true when you completed every check that applies, even when you found defects, and to false only when a check that applies could not be run.";

export function* tests(ctx: KindCtx, node: string): Flow<Produced> {
  const { rt, run, memo } = ctx;
  const returns = reportSchemas(rt).test;
  const roles = ctx.revision.nodes[node].assignments.map((id) => ctx.revision.assignments[id]);
  const worktree = ctx.payload.baseRef
    ? { workspace: { type: "worktree", baseRef: memo.branch } }
    : {};
  const calls = roles.map((assignment) => {
    const options = {
      ...agentOptions(ctx, node, worktree, assignment.role),
      title: assignment.role + " · " + node,
      brief: assignmentBrief(ctx, node, assignment, (run.base ? pinned : unpinned) + testerTask, [
        headInput(ctx),
        ["Known bugs from earlier rounds", JSON.stringify(memo.reports[node] ?? "")],
      ]),
      returns,
    };
    return { name: label(ctx, node) + "-" + assignment.role, node, role: assignment.role, options };
  });
  const starts = calls.map((call) =>
    rt.T3.agent.try(call.name, launched(ctx, call.options, call.role, firstSlot(ctx, call.role))),
  );
  const first = yield* rt.Effect.all(starts, { concurrency: calls.length });
  const results: TesterResult[] = [];
  for (const [index, call] of calls.entries()) {
    const tried = yield* callAgent(ctx, call, first[index]);
    if (tried.outcome === "failed") throw new Held(call.role + " failed: " + tried.reason);
    results.push(tried.value as TesterResult);
  }
  const blocked = calls.filter((_, i) => !results[i].passedCoverage);
  if (blocked.length)
    return {
      hold: "incomplete test coverage: " + blocked.map((c) => c.role).join(", "),
      retry: true,
    };
  const known = new Set<string>();
  const found = results.map((result, i) =>
    result.bugs.map((bug) => owned(known, calls[i].role, bug)),
  );
  const repeated = calls.filter((_, i) => new Set(found[i]).size !== found[i].length);
  if (repeated.length)
    return {
      hold: "duplicate bug IDs from " + repeated.map((c) => c.role).join(", "),
      retry: true,
    };
  const issues = [...new Set(found.flat())];
  memo.reports[node] = {
    head: run.base ? run.head : "none",
    reports: results.map((result, i) => ({
      agent: calls[i].role,
      head: result.head,
      summary: result.summary,
      bugs: result.bugs.map((bug, index) => ({ ...bug, id: found[i][index] })),
    })),
  };
  return { node, outcome: "collected", head: run.head, issues };
}

export function testers(ctx: KindCtx, node: string) {
  return roleOf(ctx, node);
}
