import type { Outcome } from "../../../domain/graph-run.ts";
import type { Answer, Flow } from "../runtime.ts";
import { digest, label, stopped, type Handler, type Produced } from "./common.ts";

function scopeBody(requirements: string, open: readonly string[]) {
  return requirements + "\n\n## Open questions\n\n" + open.map((item) => "- " + item).join("\n");
}

export function* human(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, rt } = ctx;
  const draft = digest(memo.requirements);
  const mark = draft.slice(0, 8);
  if (memo.openQuestions.length === 0) {
    memo.feedback = "";
    memo.approval = JSON.stringify({ approvedBy: "no-open-questions", revision: mark });
    return { node, outcome: "approve", draft };
  }
  const answer = yield* rt.T3.ask(label(ctx, node) + "-" + mark, {
    kind: "scope",
    title: "The analyst needs your answers for Orchestra requirements " + mark,
    choices: [
      { value: "revise", description: "Answer the open questions", requireReason: true },
      { value: "stop", description: "End this run without changes" },
    ],
    data: {
      body: scopeBody(memo.requirements, memo.openQuestions),
      revision: draft,
      draftDigest: draft,
      openQuestions: memo.openQuestions,
    },
  });
  if (rt.Option.isNone(answer)) return stopped("confirmation timed out");
  const { choice, reason } = (answer as Answer).value;
  if (choice !== "revise") return stopped("stopped by the user");
  memo.feedback = reason ?? "";
  memo.approval = "";
  const outcome: Outcome = { node, outcome: "revise", draft };
  return outcome;
}
