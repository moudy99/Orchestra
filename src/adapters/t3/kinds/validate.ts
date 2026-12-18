import { coverage } from "../../../domain/decisions.ts";
import type { Answer, Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  consult,
  fromApp,
  headInput,
  issueDetails,
  label,
  tick,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";

type Decision = { id: string; verdict: string; rationale: string };

function part(title: string, value: unknown) {
  return typeof value === "string" && value.trim() ? "**" + title + "**\n\n" + value : "";
}

function evidenceBody(ctx: Parameters<Handler>[0], open: readonly Decision[]) {
  const bugs = issueDetails(
    ctx,
    open.map((decision) => decision.id),
  );
  return open
    .map((decision, index) => {
      const bug = bugs[index] ?? {};
      const title = typeof bug.title === "string" ? " · " + bug.title : "";
      return [
        "### " + decision.id + title,
        part("Reproduction", bug.reproduction),
        part("Evidence", bug.evidence),
        part("Why the validator could not decide", decision.rationale),
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .join("\n\n");
}

function* settleEvidence(
  ctx: Parameters<Handler>[0],
  node: string,
  open: readonly Decision[],
): Flow<boolean | null | Produced> {
  const name = label(ctx, node);
  const ids = open.map((decision) => decision.id);
  yield* tick(ctx, name + "-decided", true);
  const answer = yield* ctx.rt.T3.ask(name + "-evidence", {
    kind: "evidence",
    title: "Bug evidence is inconclusive for " + ids.join(", ") + ". How should they be treated?",
    choices: [
      { value: "valid", description: "Treat them as real bugs and correct them" },
      { value: "invalid", description: "Treat them as not bugs and record that" },
      { value: "stop", description: "End this run" },
    ],
    data: { body: evidenceBody(ctx, open) },
  });
  yield* tick(ctx, name + "-ruled", false);
  if (ctx.rt.Option.isNone(answer)) return null;
  const { choice } = (answer as Answer).value;
  if (choice !== "valid" && choice !== "invalid") return null;
  if (!fromApp(answer)) return { hold: "the ruling must be given by the user in the T3 Code app" };
  return choice === "valid";
}

export function* validate(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  if (!run.pending.length) return { node, outcome: "pass", head: run.head, issues: [] };
  const value = (yield* consult(ctx, node, {
    task: "Decide for every distinct bug ID whether it is a valid defect against the approved requirements. Use inconclusive only when the evidence cannot settle it. A valid bug has no severity exemption. Decide every ID exactly once. Read-only.",
    keep: true,
    returns: reportSchemas(rt).bugs,
    inputs: [
      ["Approved requirements", approved(ctx)],
      headInput(ctx),
      ["Bugs to decide", JSON.stringify(run.pending)],
      ["Earlier decisions", memo.history.join("\n")],
    ],
  })) as { head: string; decisions: Decision[] };
  const gaps = coverage(
    run.pending,
    value.decisions.map((d) => d.id),
  );
  const complete = gaps.missing.length + gaps.duplicate.length + gaps.unexpected.length === 0;
  if ((run.base && value.head !== run.head) || !complete)
    return { hold: "stale or incomplete decisions" };
  const open = value.decisions.filter((d) => d.verdict === "inconclusive");
  const ruling = open.length ? yield* settleEvidence(ctx, node, open) : false;
  if (ruling === null)
    return { hold: "bug evidence unresolved: " + open.map((d) => d.id).join(", "), final: true };
  if (typeof ruling === "object") return ruling;
  const decided = value.decisions.map((d) => ({
    ...d,
    ...(d.verdict === "inconclusive" ? { userRuling: ruling ? "valid" : "invalid" } : {}),
    valid: d.verdict === "inconclusive" ? ruling : d.verdict === "valid",
  }));
  memo.history.push(...decided.map((d) => JSON.stringify({ gate: "qa", ...d })));
  memo.reports[node] = { head: value.head, decisions: decided };
  const fixing = decided.filter((d) => d.valid).map((d) => d.id);
  if (!fixing.length) return { node, outcome: "pass", head: value.head, issues: [] };
  return { node, outcome: "fix", head: value.head, issues: fixing };
}
