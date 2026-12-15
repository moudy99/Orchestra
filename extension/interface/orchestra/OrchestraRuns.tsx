import { allWorkflowRunNodes, groupWorkflowRuns } from "@t3tools/client-runtime/workflows";
import type { EnvironmentId, WorkflowQuestion, WorkflowRun } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRightIcon, MessageSquareIcon, WorkflowIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { WorkflowRunFeed, WorkflowStateWord } from "~/components/workflows/WorkflowRunFeed";
import { useWorkflowEnvironmentIds } from "~/components/workflows/useWorkflowEnvironmentIds";
import { cn } from "~/lib/utils";
import { useThreadShells } from "~/state/entities";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useAtomCommand } from "~/state/use-atom-command";
import { formatRelativeTimeLabel } from "~/timestampFormat";
import { findOrchestration, groupRuns, type RunGroup, type RunRow, type Snapshot } from "./logic";
import { ConductedRun } from "./OrchestraRunDetails";
import { runPrefix, runRows } from "./runs";
import { useRunIndex } from "./state";
import { useRunDetail } from "./useThreadRun";

export type ThreadRun = Readonly<{ ticket: string }>;

const stateDots: Readonly<Record<string, string>> = {
  running: "bg-emerald-500 animate-pulse",
  waiting: "bg-amber-500",
  completed: "bg-sky-500",
};

const loading = <p className="p-6 text-sm text-muted-foreground">Loading the run…</p>;

type Titles = ReadonlyMap<string, string>;

function titleOf(run: WorkflowRun, titles: Titles) {
  const key = run.subject?.key;
  return (key === undefined ? undefined : titles.get(key)) || run.subject?.title || run.title;
}

function useThreadTitles(): Titles {
  const shells = useThreadShells();
  return useMemo(() => new Map(shells.map((shell) => [shell.id, shell.title])), [shells]);
}

function rowOf(run: WorkflowRun, titles: Titles): RunRow {
  return {
    id: run.runId,
    workflow: run.workflow,
    tags: run.tags ?? [],
    status: run.status,
    title: titleOf(run, titles),
    thread: run.subject?.key ?? null,
    startedAt: run.startedAt,
    endedAt: run.endedAt,
  };
}

export function OrchestraRuns(props: {
  environmentId: EnvironmentId;
  snapshot: Snapshot | null;
  thread: ThreadRun | null;
  onLeave: () => void;
}) {
  const reachable = useWorkflowEnvironmentIds().includes(props.environmentId);
  const live = useEnvironmentQuery(
    reachable
      ? serverEnvironment.workflowsLive({ environmentId: props.environmentId, input: {} })
      : null,
  );
  const conducted = useRunIndex(3000);
  const titles = useThreadTitles();
  const [picked, setPicked] = useState(
    props.thread === null ? null : runPrefix + props.thread.ticket,
  );
  const hosted = (live.data?.runs ?? [])
    .filter((run) => run.parentRunId === null)
    .map((run) => rowOf(run, titles));
  const groups = groupRuns([...runRows(conducted, titles), ...hosted], props.snapshot);
  const shown = picked ?? groups.find((group) => group.runs.length > 0)?.runs[0]?.id ?? null;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <RunList groups={groups} selected={shown} onPick={setPicked} />
      {shown === null ? (
        <p className="p-6 text-sm text-muted-foreground">
          No Orchestra runs yet. Turn Orchestra on in the composer and send a request.
        </p>
      ) : (
        <ShownRun
          environmentId={props.environmentId}
          id={shown}
          snapshot={props.snapshot}
          known={live.data?.questions ?? []}
          onLeave={props.onLeave}
        />
      )}
    </div>
  );
}

function ShownRun(props: {
  environmentId: EnvironmentId;
  id: string;
  snapshot: Snapshot | null;
  known: readonly WorkflowQuestion[];
  onLeave: () => void;
}) {
  const conducted = useRunIndex(3000);
  const titles = useThreadTitles();
  if (!props.id.startsWith(runPrefix))
    return (
      <HostedRun
        key={props.id}
        environmentId={props.environmentId}
        runId={props.id}
        snapshot={props.snapshot}
        known={props.known}
        onLeave={props.onLeave}
      />
    );
  const entry = conducted.find((run) => runPrefix + run.ticket === props.id);
  if (entry === undefined) return loading;
  return (
    <ConductedRun
      key={props.id}
      environmentId={props.environmentId}
      entry={entry}
      snapshot={props.snapshot}
      threadTitle={
        (entry.thread === undefined ? undefined : titles.get(entry.thread)) || entry.title
      }
      onLeave={props.onLeave}
    />
  );
}

function RunList(props: {
  groups: readonly RunGroup[];
  selected: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <nav
      aria-label="Runs by orchestration"
      className="flex min-h-0 flex-col gap-1 overflow-y-auto pe-1"
    >
      {props.groups.map((group) => (
        <details key={group.id} open className="group/runs">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-accent/50">
            <ChevronRightIcon className="size-3.5 text-muted-foreground transition-transform group-open/runs:rotate-90" />
            <WorkflowIcon className="size-3.5 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{group.name}</span>
            <span className="text-xs text-muted-foreground">{group.runs.length}</span>
          </summary>
          <ul className="ms-4 flex flex-col gap-0.5 border-s ps-2">
            {group.runs.length === 0 ? (
              <li className="px-2 py-1 text-xs text-muted-foreground">No runs yet</li>
            ) : null}
            {group.runs.map((run) => (
              <RunItem
                key={run.id}
                run={run}
                selected={run.id === props.selected}
                onPick={() => props.onPick(run.id)}
              />
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}

function RunItem(props: { run: RunRow; selected: boolean; onPick: () => void }) {
  const { run } = props;
  return (
    <li>
      <button
        type="button"
        onClick={props.onPick}
        aria-current={props.selected ? "true" : undefined}
        title={new Date(run.startedAt).toLocaleString()}
        className={cn(
          "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-start text-xs outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring",
          props.selected && "bg-accent text-accent-foreground",
        )}
      >
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full bg-muted-foreground/40",
            stateDots[run.status],
          )}
        />
        <span className="min-w-0 flex-1 truncate">{run.title}</span>
        <span className="shrink-0 text-muted-foreground">
          {formatRelativeTimeLabel(run.startedAt)}
        </span>
      </button>
    </li>
  );
}

function HostedRun(props: {
  environmentId: EnvironmentId;
  runId: string;
  snapshot: Snapshot | null;
  known: readonly WorkflowQuestion[];
  onLeave: () => void;
}) {
  const { run, questions } = useRunDetail(props.environmentId, props.runId, props.known);
  if (run === null) return loading;
  const id = run.tags?.find((tag) => tag.startsWith("orch:"))?.slice(5);
  const [node] = allWorkflowRunNodes(groupWorkflowRuns([], [run], questions));
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
      <RunHeader
        environmentId={props.environmentId}
        run={run}
        name={findOrchestration(props.snapshot, id)?.name ?? "Orchestra"}
        state={node === undefined ? null : <WorkflowStateWord node={node} />}
        onLeave={props.onLeave}
      />
      {run.endedAt === null ? (
        <CancelRun environmentId={props.environmentId} runId={run.runId} />
      ) : null}
      {node === undefined ? (
        <p className="text-sm text-muted-foreground">The run has no steps to show yet.</p>
      ) : (
        <RunFeed environmentId={props.environmentId} node={node} onLeave={props.onLeave} />
      )}
    </div>
  );
}

function RunHeader(props: {
  environmentId: EnvironmentId;
  run: WorkflowRun;
  name: string;
  state: ReactNode;
  onLeave: () => void;
}) {
  const navigate = useNavigate();
  const titles = useThreadTitles();
  const thread = props.run.subject?.key;
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card px-3 py-2">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2 text-sm font-semibold">
          {props.name}
          {props.state}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {titleOf(props.run, titles) +
            " · started " +
            new Date(props.run.startedAt).toLocaleString()}
        </span>
      </span>
      {thread ? (
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            props.onLeave();
            void navigate({
              to: "/$environmentId/$threadId",
              params: { environmentId: props.environmentId, threadId: thread },
            });
          }}
        >
          <MessageSquareIcon />
          Open thread
        </Button>
      ) : null}
    </header>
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
    <Button
      variant={armed ? "destructive" : "outline"}
      size="sm"
      className="self-start"
      onClick={stop}
    >
      {armed ? "Click again to cancel the run" : "Cancel run"}
    </Button>
  );
}

function RunFeed(props: {
  environmentId: EnvironmentId;
  node: Parameters<typeof WorkflowRunFeed>[0]["node"];
  onLeave: () => void;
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
      onOpenThread={(thread) => {
        props.onLeave();
        void navigate({
          to: "/$environmentId/$threadId",
          params: {
            environmentId: thread.environmentId ?? props.environmentId,
            threadId: thread.threadId,
          },
        });
      }}
      onOpenReference={() => undefined}
    />
  );
}
