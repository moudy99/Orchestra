import type { Outcome } from "../../../domain/graph-run.ts";
import type { Answer, Flow } from "../runtime.ts";
import { digest, fromApp, label, stopped, type Handler, type Produced } from "./common.ts";

function scopeBody(requirements: string, open: readonly string[]) {
  const list = open.map((question) => "- " + question).join("\n");
  return requirements + (list ? "\n\n## Open questions\n\n" + list : "");
}

export function* human(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, rt, payload, revision } = ctx;
  const draft = digest(memo.requirements);
  const open = memo.openQuestions.length > 0;
  const thread = revision.policy.approval === "follow-thread";
  if (!open && thread && payload.runtimeMode === "full-access") {
    memo.approval = "thread-mode:full-access";
    memo.feedback = "";
    return { node, outcome: "approve", draft };
  }
  const approve = { value: "approve", description: "Plan and implement exactly this revision" };
  const revise = open
    ? "Answer the open questions for the analyst"
    : "Send feedback to the analyst";
  const answer = yield* rt.T3.ask(label(ctx, node) + "-" + draft.slice(0, 8), {
    kind: "scope",
    title: open
      ? "Orchestra requirements " + draft.slice(0, 8) + " need your decisions before approval"
      : "Approve Orchestra requirements " + draft.slice(0, 8) + "?",
    choices: [
      ...(open ? [] : [approve]),
      { value: "revise", description: revise, requireReason: true },
      { value: "stop", description: "End this run without changes" },
    ],
    data: {
      body: scopeBody(memo.requirements, memo.openQuestions),
      revision: draft,
      policy: revision.policy.approval,
      draftDigest: draft,
      openQuestions: memo.openQuestions,
    },
  });
  if (rt.Option.isNone(answer)) return stopped("confirmation timed out");
  const { choice, reason } = (answer as Answer).value;
  if (choice !== "approve" && choice !== "revise") return stopped("stopped by the user");
  if (choice === "approve" && open)
    return { hold: "the open questions must be answered before approval" };
  if (choice === "approve" && !fromApp(answer))
    return { hold: "approval must be given by the user in the T3 Code app" };
  memo.feedback = reason ?? "";
  memo.approval = choice === "approve" ? "app:" + draft.slice(0, 8) : "";
  const outcome: Outcome = { node, outcome: choice, draft };
  return outcome;
}
