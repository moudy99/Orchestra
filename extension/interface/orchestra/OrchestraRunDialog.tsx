import type { EnvironmentId } from "@t3tools/contracts";
import { allWorkflowRunNodes, groupWorkflowRuns } from "@t3tools/client-runtime/workflows";
import { useState } from "react";
import { WorkflowRunFeed } from "~/components/workflows/WorkflowRunFeed";
import { AgentLineup } from "./AgentLineup";
import { currentNode, type Snapshot, type ThreadEntry } from "./logic";
import { useThreadRun } from "./useThreadRun";

export function OrchestraRunDialog(props: {
  environmentId: EnvironmentId;
  threadId: string;
  snapshot: Snapshot | null;
  entry: ThreadEntry | null;
  onClose: () => void;
}) {
  const { run, questions, detail } = useThreadRun(props.environmentId, props.threadId, props.entry);
  const [selected, setSelected] = useState<string | null>(null);
  if (run === null || detail === null) {
    return (
      <p className="p-3 text-xs opacity-70">No Orchestra run is attached to this thread yet.</p>
    );
  }
  const [node] = allWorkflowRunNodes(groupWorkflowRuns([], [run], questions));
  const current = currentNode(detail);
  const orchestration = props.snapshot?.orchestrations.find(
    (item) => item.id === props.entry?.orchestration,
  );
  return (
    <div className="flex max-h-[70vh] flex-col gap-3 overflow-auto p-3">
      <header className="flex items-center gap-2">
        <span className="text-sm font-medium">{orchestration?.name ?? "Orchestra"}</span>
        <span className="text-xs opacity-70">{run.status}</span>
        <button type="button" className="ml-auto text-xs underline" onClick={props.onClose}>
          Close
        </button>
      </header>
      <div className="grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)] gap-3">
        <AgentLineup
          environmentId={props.environmentId}
          agents={orchestration?.agents ?? []}
          currentNode={current}
        />
        <div className="min-w-0">
          {node === undefined ? (
            <p className="text-xs opacity-70">The run has no steps to show yet.</p>
          ) : (
            <WorkflowRunFeed
              environmentId={props.environmentId}
              node={node}
              parent={null}
              shownTab={null}
              embedded
              onSelect={(runId) => setSelected(runId ?? selected)}
              onOpenThread={() => undefined}
              onOpenReference={() => undefined}
            />
          )}
        </div>
      </div>
    </div>
  );
}
