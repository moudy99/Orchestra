import type { Outcome } from "../../../domain/graph-run.ts";
import type { Answer, Flow } from "../runtime.ts";
import { digest, fromApp, label, stopped, type Handler, type Produced } from "./common.ts";

const threadModes = ["auto", "full-access"];

function claimedMode(value: Answer["value"]) {
  const raw = value as Readonly<{ threadMode?: unknown }>;
  if (raw.threadMode !== undefined) return String(raw.threadMode);
  return /^thread-mode:(\S+)$/.exec(value.reason ?? "")?.[1];
}

function markedMode(value: Answer["value"]) {
  const mode = claimedMode(value);
  return mode && threadModes.includes(mode) ? mode : undefined;
}

function approval(value: Answer["value"], policy: string, draft: string) {
  const mode = markedMode(value);
  if (!mode) return JSON.stringify({ approvedBy: "person", revision: draft.slice(0, 8) });
  if (policy !== "follow-thread") return "";
  return JSON.stringify({ approvedBy: "thread-mode", mode, revision: draft.slice(0, 8) });
}

function approvalHold(answer: Answer, open: boolean, policy: string) {
  if (open) return "the open questions must be answered before approval";
  if (!fromApp(answer)) return "approval must be given by the user in the T3 Code app";
  if (claimedMode(answer.value) === undefined) return undefined;
  if (!markedMode(answer.value)) return "a thread-mode approval must name auto or full-access";
  if (policy !== "follow-thread")
    return "a thread-mode approval is refused under the always policy";
  return undefined;
}

function scopeBody(requirements: string, open: readonly string[]) {
  const list = open.map((question) => "- " + question).join("\n");
  return requirements + (list ? "\n\n## Open questions\n\n" + list : "");
}

export function* human(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, rt, revision } = ctx;
  const draft = digest(memo.requirements);
  const open = memo.openQuestions.length > 0;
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
  const hold =
    choice === "approve"
      ? approvalHold(answer as Answer, open, revision.policy.approval)
      : undefined;
  if (hold) return { hold };
  const marked = choice === "approve" && claimedMode((answer as Answer).value) !== undefined;
  memo.feedback = marked ? "" : (reason ?? "");
  memo.approval =
    choice === "approve" ? approval((answer as Answer).value, revision.policy.approval, draft) : "";
  const outcome: Outcome = { node, outcome: choice, draft };
  return outcome;
}
