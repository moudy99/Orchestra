import type { Outcome } from "../../../domain/graph-run.ts";
import type { Answer, Flow } from "../runtime.ts";
import { digest, fromApp, label, stopped, type Handler, type Produced } from "./common.ts";

function scopeBody(requirements: string, open: readonly string[]) {
  return requirements + "\n\n## Open questions\n\n" + open.map((item) => "- " + item).join("\n");
}

type Choice = Readonly<{ value: string; description: string; requireReason?: boolean }>;

const stopChoice: Choice = { value: "stop", description: "End this run without changes" };
const answerChoices: readonly Choice[] = [
  { value: "revise", description: "Answer the open questions", requireReason: true },
  stopChoice,
];
const confirmChoices: readonly Choice[] = [
  { value: "approve", description: "Approve the plan and start the work" },
  { value: "revise", description: "Ask for changes to the plan", requireReason: true },
  stopChoice,
];

export function* human(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, rt } = ctx;
  const draft = digest(memo.requirements);
  const mark = draft.slice(0, 8);
  const open = memo.openQuestions.length > 0;
  if (!open && !ctx.revision.nodes[node].settings?.confirm) {
    memo.feedback = "";
    memo.approval = JSON.stringify({ approvedBy: "no-open-questions", revision: mark });
    return { node, outcome: "approve", draft };
  }
  const answer = yield* rt.T3.ask(label(ctx, node) + "-" + mark, {
    kind: "scope",
    title: open
      ? "The analyst needs your answers for Orchestra requirements " + mark
      : "Approve the Orchestra plan " + mark + "?",
    choices: open ? answerChoices : confirmChoices,
    data: {
      body: open ? scopeBody(memo.requirements, memo.openQuestions) : memo.requirements,
      revision: draft,
      draftDigest: draft,
      ...(open ? { openQuestions: memo.openQuestions } : {}),
    },
  });
  if (rt.Option.isNone(answer)) return stopped("confirmation timed out");
  const { choice, reason } = (answer as Answer).value;
  if (choice === "approve" && !open) {
    if (!fromApp(answer)) return { hold: "approval must be given by the user in the T3 Code app" };
    memo.feedback = "";
    memo.approval = JSON.stringify({ approvedBy: "user", revision: mark });
    return { node, outcome: "approve", draft };
  }
  if (choice !== "revise") return stopped("stopped by the user");
  memo.feedback = reason ?? "";
  memo.approval = "";
  const outcome: Outcome = { node, outcome: "revise", draft };
  return outcome;
}
