import { readWorkflowQuestion } from "@t3tools/client-runtime/workflows";
import type {
  EnvironmentId,
  WorkflowQuestion,
  WorkflowRun,
  WorkflowStep,
} from "@t3tools/contracts";
import { useEffect, useRef } from "react";
import { useWorkflowEnvironmentIds } from "~/components/workflows/useWorkflowEnvironmentIds";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useAtomCommand } from "~/state/use-atom-command";
import {
  autoApproval,
  pickRun,
  runModels,
  type Question,
  type RunDetail,
  type Step,
  type ThreadEntry,
} from "./logic";

function record(value: unknown): Readonly<Record<string, unknown>> | null {
  if (typeof value === "string") {
    try {
      return record(JSON.parse(value));
    } catch {
      return null;
    }
  }
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function stateOf(step: WorkflowStep): Step["state"] {
  if (step.status === "completed") return "done";
  if (step.status === "failed") return "failed";
  return step.kind === "ask" ? "waiting" : "running";
}

function stepOf(step: WorkflowStep): Step {
  const state = stateOf(step);
  const outcome = text(record(step.result)?.["outcome"]) ?? step.said ?? step.detail;
  const local = step.kind === "agent" && step.threadId !== null && step.environmentId === null;
  return {
    id: step.name,
    label: step.name,
    state,
    ...(outcome === null ? {} : { outcome }),
    ...(local && step.threadId !== null ? { thread: step.threadId } : {}),
  };
}

function intakeOf(steps: readonly WorkflowStep[]) {
  const payload = record(steps.find((step) => step.name === "intake")?.result);
  const project = text(payload?.["project"]);
  const requestSha256 = text(payload?.["requestSha256"])?.toLowerCase();
  return {
    ...(project === undefined ? {} : { project }),
    ...(requestSha256 === undefined ? {} : { requestSha256 }),
  };
}

function questionOf(question: WorkflowQuestion): Question {
  const data = record(record(question.request)?.["data"]);
  const policy = text(data?.["policy"]);
  const open = data?.["openQuestions"];
  const blocked = Array.isArray(open) && open.length > 0;
  const title = readWorkflowQuestion(question).title;
  return policy === undefined
    ? { id: question.name, title, blocked }
    : { id: question.name, title, policy, blocked };
}

function aboutThread(run: WorkflowRun, threadId: string, ticket: string | undefined) {
  if (run.subject?.key === threadId) return true;
  return ticket !== undefined && (run.tags ?? []).includes("ticket:" + ticket);
}

export function useThreadRun(
  environmentId: EnvironmentId,
  threadId: string | null,
  entry: ThreadEntry | null,
) {
  const enabled = useWorkflowEnvironmentIds().includes(environmentId) && threadId !== null;
  const about = useEnvironmentQuery(
    enabled
      ? serverEnvironment.workflowRunsAbout({ environmentId, input: { subject: threadId } })
      : null,
  );
  const live = useEnvironmentQuery(
    enabled ? serverEnvironment.workflowsLive({ environmentId, input: {} }) : null,
  );
  const known = new Map<string, WorkflowRun>();
  for (const run of [...(about.data?.runs ?? []), ...(live.data?.runs ?? [])]) {
    if (threadId !== null && aboutThread(run, threadId, entry?.ticket)) known.set(run.runId, run);
  }
  const chosen = pickRun(
    [...known.values()].map((run) => ({
      id: run.runId,
      workflow: run.workflow,
      startedAt: run.startedAt,
      tags: run.tags ?? [],
    })),
    entry?.ticket,
  );
  return useRunDetail(environmentId, chosen?.id ?? null, [
    ...(live.data?.questions ?? []),
    ...(about.data?.questions ?? []),
  ]);
}

export function useRunDetail(
  environmentId: EnvironmentId,
  runId: string | null,
  known: readonly WorkflowQuestion[] = [],
) {
  const detail = useEnvironmentQuery(
    runId === null ? null : serverEnvironment.workflowRun({ environmentId, input: { runId } }),
  );
  const data = detail.data?.run.runId === runId ? detail.data : null;
  if (data === null || data === undefined) return { run: null, questions: [], detail: null };
  const run = data.run;
  const questions = (data.questions ?? known).filter(
    (question, index, all) =>
      question.runId === run.runId &&
      all.findIndex((other) => other.runId === question.runId && other.name === question.name) ===
        index,
  );
  const raw = (name: string) => record(data.steps.find((step) => step.name === name)?.result);
  const models = runModels(raw("intake"), raw("library"));
  const detailOf: RunDetail = {
    run: {
      id: run.runId,
      workflow: run.workflow,
      state: run.status,
      ...(run.detail === null ? {} : { reason: run.detail }),
      tags: run.tags ?? [],
    },
    steps: data.steps.map(stepOf),
    questions: questions.map(questionOf),
    intake: intakeOf(data.steps),
    ...(models ? { models } : {}),
  };
  return { run, questions, detail: detailOf };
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
    reportFailure: false,
  });
  const questionId = detail === null ? null : autoApproval(entry, detail, threadMode);
  const sent = useRef<string | null>(null);
  const runId = detail?.run.id ?? null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- answers a workflow question on the server once it appears
  useEffect(() => {
    if (questionId === null || runId === null || sent.current === questionId) return;
    sent.current = questionId;
    void answer({
      environmentId,
      input: { runId, name: questionId, choice: "approve", reason: "thread-mode:" + threadMode },
    }).then((result) => {
      if (result._tag === "Success") onApproved(threadMode);
    });
  }, [answer, environmentId, onApproved, questionId, runId, threadMode]);
}
