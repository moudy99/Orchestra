import { consult, digest, type Handler, type Produced } from "./common.ts";
import { reportSchemas } from "../reports.ts";
import type { Flow } from "../runtime.ts";

const noStatus = " Write only the requirements. Leave out any status, approval or revision line.";
const folderRule =
  noStatus +
  " The project folder is not under Git, so the change is made directly in its files with no branch and no commit. Do not ask about Git, branches or commits.";
const statusRule =
  noStatus +
  " When the run changes files, Orchestra has the change committed on its own branch and never pushes it. Do not ask whether to commit, and never require the change to stay uncommitted. If the request itself asks for no commit, say in the requirements that Orchestra commits on its own branch and pushes nothing.";

export function* requirements(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, payload, rt } = ctx;
  const first = !memo.requirements;
  const rule = ctx.run.base ? statusRule : folderRule;
  if (first && payload.requirements?.trim()) memo.requirements = payload.requirements;
  else {
    const task = first
      ? "Draft the requirements for the request. You cannot talk to the user in this step, so list every decision only the user can make as an open question." +
        rule
      : "Revise the requirements using the user's feedback. Keep unchanged criteria and their numbers stable. Drop every open question the feedback answers, and keep one only when the work cannot start without that decision." +
        rule;
    const value = (yield* consult(ctx, node, {
      task,
      keep: true,
      returns: reportSchemas(rt).requirements,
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
    memo.reports[node] = value;
  }
  return { node, outcome: "draft", draft: digest(memo.requirements) };
}
