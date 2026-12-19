import type { EnvironmentId } from "@t3tools/contracts";
import { ChevronRightIcon, WorkflowIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "~/lib/utils";
import { useQuietThreadShells } from "~/state/entities";
import { formatRelativeTimeLabel } from "~/timestampFormat";
import { groupRuns, type RunGroup, type RunRow, type Snapshot } from "./logic";
import { ConductedRun } from "./OrchestraRunDetails";
import { runPrefix, runRows, type RunEntry } from "./runs";
import { useSharedRunIndex } from "./state";

export type ThreadRun = Readonly<{ ticket: string }>;

const stateDots: Readonly<Record<string, string>> = {
  running: "bg-success motion-safe:animate-status-pulse",
  waiting: "bg-warning",
  paused: "bg-warning",
  completed: "bg-info",
};

type Titles = ReadonlyMap<string, string>;

function useThreadTitles(): Titles {
  const shells = useQuietThreadShells();
  return useMemo(() => new Map(shells.map((shell) => [shell.id, shell.title])), [shells]);
}

export function OrchestraRuns(props: {
  environmentId: EnvironmentId;
  snapshot: Snapshot | null;
  thread: ThreadRun | null;
  onLeave: () => void;
}) {
  const runs = useSharedRunIndex();
  const titles = useThreadTitles();
  const [picked, setPicked] = useState(
    props.thread === null ? null : runPrefix + props.thread.ticket,
  );
  const rows = runRows(runs, titles);
  const groups = groupRuns(rows, props.snapshot);
  const first = groups.find((group) => group.runs.length > 0)?.runs[0]?.id ?? null;
  const shown = rows.some((row) => row.id === picked) ? picked : first;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <RunList groups={groups} selected={shown} onPick={setPicked} />
      <ShownRun
        environmentId={props.environmentId}
        entry={runs.find((run) => runPrefix + run.ticket === shown) ?? null}
        loading={picked !== null && runs.length === 0}
        snapshot={props.snapshot}
        titles={titles}
        onLeave={props.onLeave}
      />
    </div>
  );
}

function ShownRun(props: {
  environmentId: EnvironmentId;
  entry: RunEntry | null;
  loading: boolean;
  snapshot: Snapshot | null;
  titles: Titles;
  onLeave: () => void;
}) {
  const { entry } = props;
  if (entry === null && props.loading)
    return <p className="p-6 text-sm text-muted-foreground">Loading the run…</p>;
  if (entry === null)
    return (
      <p className="p-6 text-sm text-muted-foreground">
        No Orchestra runs yet. Turn Orchestra on in the composer and send a request.
      </p>
    );
  return (
    <ConductedRun
      key={entry.ticket}
      environmentId={props.environmentId}
      entry={entry}
      snapshot={props.snapshot}
      threadTitle={
        (entry.thread === undefined ? undefined : props.titles.get(entry.thread)) || entry.title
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
