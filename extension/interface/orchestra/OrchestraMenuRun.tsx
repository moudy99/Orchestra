import type { EnvironmentId } from "@t3tools/contracts";
import { CheckIcon, ChevronRightIcon, PauseIcon, XIcon } from "lucide-react";
import { cn } from "~/lib/utils";
import { AgentModelPicker } from "./AgentModelPicker";
import { agentLabel, type Model, type SnapshotAgent, type SnapshotNode } from "./logic";
import { ModelBadge } from "./ModelBadge";
import { useNow } from "./OrchestraRunDetails";
import {
  elapsed,
  routeMarks,
  runDetail,
  runWords,
  agentRanModel,
  agentSince,
  type RouteMark,
  type RunEntry,
  type RunView,
} from "./runs";

export function RunLine(props: { run: RunEntry; view: RunView | null }) {
  const { run, view } = props;
  const live = run.state === "running" || run.state === "waiting";
  const now = useNow(live);
  const fresh = view !== null && view.state === run.state ? view : null;
  return (
    <span className="truncate text-xs text-muted-foreground">
      <span aria-live="polite">
        {[runWords(run), runDetail(fresh)].filter(Boolean).join(" · ")}
      </span>
      {" · " + elapsed(run.startedAt, live ? now : run.updatedAt)}
    </span>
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

function stopName(stop: SnapshotNode) {
  return stop.label === stop.node ? (stopWords[stop.kind] ?? stop.label) : stop.label;
}

const markWords: Readonly<Record<RouteMark, string>> = {
  done: "done",
  running: "working now",
  waiting: "waiting for you",
  paused: "paused",
  failed: "failed",
  passed: "passed",
  ahead: "not started",
};

const markTones: Readonly<Record<RouteMark, string>> = {
  done: "border-success/30 bg-success/10 text-success-foreground",
  running: "border-success/50 bg-success/15 text-success-foreground",
  waiting: "border-warning/50 bg-warning/15 text-warning-foreground",
  paused: "border-warning/50 bg-warning/15 text-warning-foreground",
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
      {stopName(stop)}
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
  if (props.mark === "waiting" || props.mark === "paused")
    return <PauseIcon aria-hidden className="size-3" />;
  return null;
}

export function MenuTeam(props: {
  environmentId: EnvironmentId;
  agents: readonly SnapshotAgent[];
  working: readonly string[];
  view: RunView | null;
  models?: Readonly<Record<string, Model | null>>;
  onModelChange?: (role: string, model: Model) => void;
}) {
  const now = useNow(props.working.length > 0);
  if (props.agents.length === 0)
    return <p className="text-xs text-muted-foreground">No agents to show.</p>;
  return (
    <ul aria-label="Agents of this orchestration" className="flex flex-col">
      {props.agents.map((agent, index) => {
        const working = props.working.includes(agent.role);
        const since = working ? agentSince(props.view, agent.role) : null;
        return (
          <li key={agent.role} className="relative flex items-center gap-2.5 py-1.5">
            {index === props.agents.length - 1 ? null : (
              <span
                aria-hidden
                className="absolute start-[7px] top-[calc(50%+8px)] -bottom-[calc(50%-8px)] w-0.5 bg-border"
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative flex size-4 shrink-0 items-center justify-center rounded-full border-2 bg-popover",
                working ? "border-success ring-3 ring-success/20" : "border-border",
              )}
            >
              {working ? (
                <span className="size-1.5 motion-safe:animate-status-pulse rounded-full bg-success" />
              ) : null}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-sm",
                working && "font-semibold text-success-foreground",
              )}
            >
              {agentLabel(agent)}
              {working ? (
                <span className="font-normal text-muted-foreground">
                  {" · working" + (since === null ? "" : " · " + elapsed(since, now))}
                </span>
              ) : null}
            </span>
            <span className="flex w-40 shrink-0 justify-start">
              <TeamModel {...props} agent={agent} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function TeamModel(props: {
  environmentId: EnvironmentId;
  agent: SnapshotAgent;
  view: RunView | null;
  models?: Readonly<Record<string, Model | null>>;
  onModelChange?: (role: string, model: Model) => void;
}) {
  const { agent } = props;
  const picked =
    props.models && Object.hasOwn(props.models, agent.role)
      ? (props.models[agent.role] ?? null)
      : agent.model;
  const change = props.onModelChange;
  return change ? (
    <AgentModelPicker
      environmentId={props.environmentId}
      agentName={agentLabel(agent)}
      model={picked}
      onChange={(next) => change(agent.role, next)}
    />
  ) : (
    <ModelBadge
      environmentId={props.environmentId}
      model={agentRanModel(props.view, agent.role) ?? picked}
    />
  );
}
