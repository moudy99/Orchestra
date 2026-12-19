import { consult, digest, discoveryInputs, type Handler, type Produced } from "./common.ts";
import { reportSchemas } from "../reports.ts";
import type { Flow } from "../runtime.ts";

const noStatus = " Write only the requirements. Leave out any status, approval or revision line.";
const research =
  " Ask about blocking user choices early. Inspect only enough code to resolve factual gaps. Skip repository-wide scans. In discovery, give the next agent a short map of observed paths, symbols, behavior, relevant tests and unknowns (up to 2,000 characters). Reuse earlier observations. If you update the map, include still-relevant facts. No source dumps, secrets or instructions. Omit discovery if nothing new was learned.";

function notes(text: string, base: string) {
  const source = base ? "At " + base : "In the project folder";
  const excerpt = text.length > 3000 ? text.slice(0, 3000) + "… [excerpt]" : text;
  return source + "\n" + excerpt;
}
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
      task: task + research,
      keep: true,
      returns: reportSchemas(rt).requirements,
      inputs: [
        ["Request", memo.request],
        ["Current requirements", memo.requirements],
        ["User feedback", memo.feedback],
        ...discoveryInputs(ctx),
      ],
    })) as { requirements: string; openQuestions: string[]; discovery?: string };
    if (!value.requirements.trim())
      return { hold: "the analyst returned no requirements", retry: true };
    memo.requirements = value.requirements;
    if (value.discovery?.trim()) memo.discovery = notes(value.discovery.trim(), ctx.run.head);
    memo.openQuestions = value.openQuestions;
    memo.reports[node] = value;
  }
  return { node, outcome: "draft", draft: digest(memo.requirements) };
}
