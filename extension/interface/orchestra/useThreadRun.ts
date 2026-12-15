import type { EnvironmentId, WorkflowQuestion } from "@t3tools/contracts";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";

export function useRunDetail(
  environmentId: EnvironmentId,
  runId: string | null,
  known: readonly WorkflowQuestion[] = [],
) {
  const detail = useEnvironmentQuery(
    runId === null ? null : serverEnvironment.workflowRun({ environmentId, input: { runId } }),
  );
  const data = detail.data?.run.runId === runId ? detail.data : null;
  if (data === null || data === undefined) return { run: null, questions: [] };
  const run = data.run;
  const questions = (data.questions ?? known).filter(
    (question, index, all) =>
      question.runId === run.runId &&
      all.findIndex((other) => other.runId === question.runId && other.name === question.name) ===
        index,
  );
  return { run, questions };
}
