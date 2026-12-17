import type { EnvironmentId } from "@t3tools/contracts";
import { ArrowUpRightIcon, CheckIcon, ChevronRightIcon, PauseIcon, XIcon } from "lucide-react";
import { cn } from "~/lib/utils";
import type { SnapshotNode } from "./logic";
import { ModelBadge } from "./ModelBadge";
import { useNow } from "./OrchestraRunDetails";
import {
  elapsed,
  routeMarks,
  runDetail,
  runWords,
  type RouteMark,
  type RunEntry,
  type RunView,
} from "./runs";

const rowTones: Readonly<Record<string, string>> = {
  running: "bg-success/6",
  waiting: "bg-warning/6",
};

const dotTones: Readonly<Record<string, string>> = {
  running: "motion-safe:animate-status-pulse bg-success",
  waiting: "bg-warning",
  completed: "bg-info",
  stopped: "bg-destructive",
};

export function RunRow(props: {
  environmentId: EnvironmentId;
  run: RunEntry;
  view: RunView | null;
  onOpen: () => void;
}) {
  const { run, view } = props;
  const live = run.state === "running" || run.state === "waiting";
  const now = useNow(live);
  const fresh = view !== null && view.state === run.state ? view : null;
  const detail = runDetail(fresh);
  const working = fresh?.steps.filter((step) => step.state === "running") ?? [];
  const model = working.length === 1 ? working[0]?.model : undefined;
  return (
    <div className={cn("flex items-center gap-2 border-t px-2 py-1.5", rowTones[run.state])}>
      <button
        type="button"
        onClick={props.onOpen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1 text-start outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dotTones[run.state])} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span aria-live="polite" className="truncate text-xs font-medium">
            {runWords(run)}
          </span>
          <span className="truncate text-[11px] text-muted-foreground">
            {[detail, elapsed(run.startedAt, live ? now : run.updatedAt)]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        {model === undefined ? null : (
          <span className="flex min-w-0 max-w-[40%] justify-end">
            <ModelBadge environmentId={props.environmentId} model={model} />
          </span>
        )}
        <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="sr-only">Open this run</span>
      </button>
    </div>
  );
}

const stopWords: Readonly<Record<string, string>> = {
  requirements: "Interview",
  human: "You",
  design: "Plan",
  change: "Build",
  inspect: "Review",
  "score-review": "Score",
  "parallel-tests": "Test",
  "validate-bugs": "Triage",
  summarize: "Report",
};

const markWords: Readonly<Record<RouteMark, string>> = {
  done: "done",
  running: "working now",
  waiting: "waiting for you",
  failed: "failed",
  passed: "passed",
  ahead: "not started",
};

const markTones: Readonly<Record<RouteMark, string>> = {
  done: "border-success/30 bg-success/10 text-success-foreground",
  running: "border-success/50 bg-success/15 text-success-foreground",
  waiting: "border-warning/50 bg-warning/15 text-warning-foreground",
  failed: "border-destructive/40 bg-destructive/10 text-destructive",
  passed: "bg-muted text-muted-foreground",
  ahead: "border-dashed text-muted-foreground",
};

export function RouteStrip(props: {
  route: readonly SnapshotNode[];
  view: RunView | null;
  label?: string;
}) {
  const { route, view } = props;
  if (route.length === 0) return null;
  const marks =
    view === null
      ? null
      : routeMarks(
          route.map((stop) => stop.node),
          view,
        );
  return (
    <ol
      aria-label={props.label ?? "Steps of this orchestration"}
      className="flex flex-wrap items-center gap-y-1.5"
    >
      {route.map((stop, index) => (
        <li key={stop.node} className="flex items-center">
          {index === 0 ? null : (
            <ChevronRightIcon aria-hidden className="size-3.5 text-muted-foreground/50" />
          )}
          <RouteStop stop={stop} {...(marks === null ? {} : { mark: marks[index] ?? "ahead" })} />
        </li>
      ))}
    </ol>
  );
}

function RouteStop(props: { stop: SnapshotNode; mark?: RouteMark }) {
  const { stop, mark } = props;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
        mark === undefined ? "text-muted-foreground" : markTones[mark],
      )}
    >
      {mark === undefined ? null : <MarkIcon mark={mark} />}
      {stop.label === stop.node ? (stopWords[stop.kind] ?? stop.label) : stop.label}
      {mark === undefined ? null : <span className="sr-only">{", " + markWords[mark]}</span>}
    </span>
  );
}

function MarkIcon(props: { mark: RouteMark }) {
  if (props.mark === "done") return <CheckIcon aria-hidden className="size-3" />;
  if (props.mark === "failed") return <XIcon aria-hidden className="size-3" />;
  if (props.mark === "running")
    return (
      <span
        aria-hidden
        className="size-1.5 motion-safe:animate-status-pulse rounded-full bg-success"
      />
    );
  if (props.mark === "waiting") return <PauseIcon aria-hidden className="size-3" />;
  return null;
}
