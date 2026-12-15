import type { EnvironmentId } from "@t3tools/contracts";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { historyOf, type Run } from "./logic";

export function OrchestrationHistory(props: {
  environmentId: EnvironmentId;
  orchestrationId: string;
}) {
  const live = useEnvironmentQuery(
    serverEnvironment.workflowsLive({ environmentId: props.environmentId, input: {} }),
  );
  const runs: Run[] = (live.data?.runs ?? []).map((run) => ({
    id: run.runId,
    workflow: run.workflow,
    startedAt: run.startedAt,
    tags: run.tags ?? [],
  }));
  const history = historyOf(runs, props.orchestrationId);
  if (history.length === 0)
    return <p className="text-xs opacity-70">No runs of this orchestration yet.</p>;
  return (
    <ul className="flex flex-col gap-1">
      {history.map((run) => (
        <li key={run.id} className="flex items-center gap-2 text-xs">
          <span className="opacity-70">{run.startedAt}</span>
          <a
            className="underline"
            href={"/workflows?env=" + props.environmentId + "&run=" + run.id}
          >
            {run.id}
          </a>
        </li>
      ))}
    </ul>
  );
}
