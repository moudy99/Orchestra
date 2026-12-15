import type { EnvironmentId, WorkflowQuestion, WorkflowRun } from "@t3tools/contracts";
import { useAtomCommand } from "~/state/command";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { autoApproval, pickRun, type RunDetail, type Step, type ThreadEntry } from "./logic";

function stepState(status: string): Step["state"] {
  if (status === "completed") return "done";
  if (status === "failed") return "failed";
  if (status === "running") return "running";
  return "pending";
}

function stepsOf(run: WorkflowRun): Step[] {
  const steps: Step[] = [];
  for (const step of run.steps ?? []) {
    const id = step.name;
    const state = stepState(step.status);
    steps.push({
      id,
      label: step.name,
      state: step.kind === "ask" && state === "running" ? "waiting" : state,
      outcome: step.detail ?? undefined,
    });
    if (state === "done" && step.kind === "agent") {
      steps.push({
        id: id + "-done",
        label: step.name,
        state: "done",
        outcome: step.said ?? step.detail ?? "done",
      });
    }
  }
  return steps;
}

export function useThreadRun(
  environmentId: EnvironmentId,
  threadId: string,
  entry: ThreadEntry | null,
) {
  const about = useEnvironmentQuery(
    serverEnvironment.workflowRunsAbout({ environmentId, input: { subject: threadId } }),
  );
  const runs: WorkflowRun[] = about.data?.runs ?? [];
  const chosen = pickRun(
    runs.map((run) => ({
      id: run.runId,
      workflow: run.workflow,
      startedAt: run.startedAt,
      tags: run.tags ?? [],
    })),
    entry?.ticket,
  );
  const detail = useEnvironmentQuery(
    chosen === null
      ? null
      : serverEnvironment.workflowRun({ environmentId, input: { runId: chosen.id } }),
  );
  const run = detail.data?.run ?? null;
  const questions: WorkflowQuestion[] = (about.data?.questions ?? []).filter(
    (question) => run !== null && question.runId === run.runId,
  );
  const detailOf: RunDetail | null =
    run === null
      ? null
      : {
          run: {
            id: run.runId,
            workflow: run.workflow,
            state: run.status,
            reason: run.detail ?? undefined,
            tags: run.tags ?? [],
          },
          steps: stepsOf(run),
          questions: questions.map((question) => ({
            id: question.name,
            title: question.title ?? question.name,
            policy:
              typeof question.data === "object" &&
              question.data !== null &&
              "policy" in question.data
                ? String((question.data as { policy?: unknown }).policy)
                : undefined,
          })),
        };
  return { run, questions, detail: detailOf, about };
}

export function useAutoApproval(
  environmentId: EnvironmentId,
  detail: RunDetail | null,
  threadMode: string,
  entry: ThreadEntry | null,
  onApproved: (questionId: string) => void,
) {
  const answer = useAtomCommand(serverEnvironment.answerWorkflowQuestion, {
    label: "orchestra approval",
  });
  const questionId = detail === null ? null : autoApproval(entry, detail, threadMode);
  return async (reason: string) => {
    if (questionId === null || detail === null) return false;
    await answer({
      environmentId,
      input: { runId: detail.run.id, name: questionId, choice: "approve", reason },
    });
    onApproved(questionId);
    return true;
  };
}
