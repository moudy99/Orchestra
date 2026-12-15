import { allWorkflowRunNodes, groupWorkflowRuns } from "@t3tools/client-runtime/workflows";
import type { EnvironmentId } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Dialog, DialogHeader, DialogPopup, DialogTitle } from "~/components/ui/dialog";
import { WorkflowRunFeed, WorkflowStateWord } from "~/components/workflows/WorkflowRunFeed";
import { serverEnvironment } from "~/state/server";
import { useAtomCommand } from "~/state/use-atom-command";
import { AgentLineup } from "./AgentLineup";
import { currentNode, findOrchestration, rolesAt, type Snapshot, type ThreadEntry } from "./logic";
import { useThreadRun } from "./useThreadRun";

export function OrchestraRunDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  environmentId: EnvironmentId;
  threadId: string | null;
  snapshot: Snapshot | null;
  entry: ThreadEntry | null;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogPopup className="sm:max-w-5xl">
        {props.open ? <RunPanel {...props} /> : null}
      </DialogPopup>
    </Dialog>
  );
}

function RunPanel(props: {
  environmentId: EnvironmentId;
  threadId: string | null;
  snapshot: Snapshot | null;
  entry: ThreadEntry | null;
}) {
  const { run, questions, detail } = useThreadRun(props.environmentId, props.threadId, props.entry);
  const orchestration = findOrchestration(props.snapshot, props.entry?.orchestration);
  const title = orchestration?.name ?? "Orchestra";
  if (run === null || detail === null) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="px-6 pb-6 text-sm text-muted-foreground">
          No Orchestra run is linked to this thread yet. It appears here once the agent starts it.
        </p>
      </>
    );
  }
  const [node] = allWorkflowRunNodes(groupWorkflowRuns([], [run], questions));
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <span>{title}</span>
          {node === undefined ? null : <WorkflowStateWord node={node} />}
        </DialogTitle>
      </DialogHeader>
      <div className="grid max-h-[70vh] grid-cols-1 gap-4 overflow-auto px-6 pb-6 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <AgentLineup
            environmentId={props.environmentId}
            agents={orchestration?.agents ?? []}
            current={rolesAt(orchestration, currentNode(detail))}
            {...(props.entry?.models ? { chosen: props.entry.models } : {})}
          />
          {run.endedAt === null ? (
            <CancelRun environmentId={props.environmentId} runId={run.runId} />
          ) : null}
        </div>
        <div className="min-w-0">
          {node === undefined ? (
            <p className="text-sm text-muted-foreground">The run has no steps to show yet.</p>
          ) : (
            <RunFeed environmentId={props.environmentId} node={node} />
          )}
        </div>
      </div>
    </>
  );
}

function CancelRun(props: { environmentId: EnvironmentId; runId: string }) {
  const cancel = useAtomCommand(serverEnvironment.cancelWorkflowRun, {
    label: "orchestra cancel",
  });
  const [armed, setArmed] = useState(false);
  const stop = () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    void cancel({ environmentId: props.environmentId, input: { runId: props.runId } });
  };
  return (
    <Button variant={armed ? "destructive" : "outline"} size="sm" onClick={stop}>
      {armed ? "Click again to cancel the run" : "Cancel run"}
    </Button>
  );
}

function RunFeed(props: {
  environmentId: EnvironmentId;
  node: Parameters<typeof WorkflowRunFeed>[0]["node"];
}) {
  const navigate = useNavigate();
  return (
    <WorkflowRunFeed
      environmentId={props.environmentId}
      node={props.node}
      parent={null}
      shownTab={null}
      embedded
      onSelect={() => undefined}
      onOpenThread={(thread) =>
        void navigate({
          to: "/$environmentId/$threadId",
          params: {
            environmentId: thread.environmentId ?? props.environmentId,
            threadId: thread.threadId,
          },
        })
      }
      onOpenReference={() => undefined}
    />
  );
}
