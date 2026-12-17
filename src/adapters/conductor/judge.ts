import { targetOf, tokenOf, type Token } from "./instruct.ts";
import { refuse, type Journal, type Refused, type Reply, type ThreadView } from "./journal.ts";
import type { Pending } from "./runtime.ts";
import { extractJson, shapeMismatch, type Shape } from "./shape.ts";

const failedStates = new Set(["failed", "cancelled", "interrupted", "rolled_back"]);
const workingStates = new Set(["preparing", "queued", "starting", "running", "waiting"]);

export type Verdict = Readonly<{ value: unknown; parent?: string }> | Refused;

export function intakeThread(journal: Journal) {
  const found = journal.entries.find((entry) => entry.name === "intake")?.value;
  const thread = (found as Readonly<{ threadId?: unknown }> | undefined)?.threadId;
  return typeof thread === "string" && thread !== "new" ? thread : undefined;
}

function usedThreads(journal: Journal) {
  return journal.entries.flatMap((entry) => {
    const thread = (entry.value as Readonly<{ thread?: Token }> | null)?.thread;
    return thread?.id ? [thread.id] : [];
  });
}

function wrongParent(journal: Journal, view: ThreadView): Reply | null {
  if (view.relationship !== "subagent" || !view.parentThreadId)
    return refuse("not-a-subagent", "Start the agent with delegate_task and submit its thread");
  const expected = journal.parent ?? intakeThread(journal);
  if (expected && view.parentThreadId !== expected)
    return refuse("not-this-threads-agent", "That agent was not started from this run's thread");
  return null;
}

function sameTask(given: string, issued: string) {
  const slashes = (text: string) => text.trim().replace(/[\\/]+/g, "/");
  return slashes(given) === slashes(issued);
}

function wrongAgent(journal: Journal, pending: Pending, id: string, view: ThreadView) {
  if (usedThreads(journal).includes(id))
    return refuse("thread-used", "That agent thread already answered another step");
  const parent = wrongParent(journal, view);
  if (parent) return parent;
  const task = journal.issued[pending.name]?.task;
  if (!task || !sameTask(view.task, task))
    return refuse(
      "wrong-task",
      "That agent was not started with the task of " + pending.name + ". Submit the right thread",
    );
  const target = targetOf(pending);
  const same =
    !target ||
    (view.providerInstanceId === target.providerInstanceId && view.model === target.model);
  if (same) return null;
  const wanted = target.providerInstanceId + " " + target.model;
  return refuse("wrong-model", "This step must run on " + wanted + ". Start it again there");
}

function resultOf(pending: Pending, view: ThreadView) {
  const value = extractJson(view.text);
  if (value === undefined) return { reason: "the agent did not end with the required JSON" };
  const problem = shapeMismatch(pending.options.returns as Shape, value);
  return problem === null ? { value } : { reason: "the agent's result is not valid: " + problem };
}

export function judged(
  journal: Journal,
  pending: Pending,
  id: string,
  view: ThreadView | undefined,
): Verdict {
  if (!view)
    return {
      refusal: refuse(
        "unknown-thread",
        "T3 Code could not show thread " + id + ". Pass the subagent's own thread id",
      ),
    };
  const wrong = wrongAgent(journal, pending, id, view);
  if (wrong) return { refusal: wrong };
  const thread = tokenOf(pending, id);
  const parent = view.parentThreadId ?? undefined;
  if (workingStates.has(view.status))
    return { refusal: refuse("not-finished", "The agent is still " + view.status + ". Wait") };
  if (failedStates.has(view.status)) {
    const reason = "the agent's turn ended as " + view.status;
    return { value: { outcome: "failed", reason, thread }, parent };
  }
  if (view.status !== "completed")
    return { refusal: refuse("unknown-state", "The agent's thread is " + view.status) };
  const result = resultOf(pending, view);
  if ("reason" in result)
    return { value: { outcome: "failed", reason: result.reason, thread }, parent };
  return { value: { outcome: "done", value: result.value, thread }, parent };
}
