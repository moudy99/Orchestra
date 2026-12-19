import type { EnvironmentId } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { MessageSquareIcon, UserIcon } from "lucide-react";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { AgentAvatar, AgentLineup } from "./AgentLineup";
import { findOrchestration, type Snapshot } from "./logic";
import { ModelBadge } from "./ModelBadge";
import {
  agentName,
  elapsed,
  parseStepDetail,
  resultFields,
  stepDetailsPath,
  usedModels,
  workingRoles,
  type RunEntry,
  type RunStep,
  type RunView,
  type StepDetail,
} from "./runs";
import { useRunView } from "./state";

const stateWords: Readonly<Record<string, string>> = {
  running: "Working",
  waiting: "Waiting for you",
  paused: "Paused",
  completed: "Completed",
  stopped: "Stopped",
  done: "Done",
  failed: "Failed",
  answered: "Answered",
};

const stateTones: Readonly<Record<string, string>> = {
  running: "border-success/40 bg-success/10 text-success-foreground",
  waiting: "border-warning/40 bg-warning/10 text-warning-foreground",
  paused: "border-warning/40 bg-warning/10 text-warning-foreground",
  completed: "border-info/40 bg-info/10 text-info-foreground",
  done: "border-info/40 bg-info/10 text-info-foreground",
  failed: "border-destructive/40 bg-destructive/10 text-destructive",
};

export function useNow(live: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [live]);
  return now;
}

function StateWord(props: { state: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium text-muted-foreground",
        stateTones[props.state],
      )}
    >
      {props.state === "running" ? (
        <span
          aria-hidden
          className="size-1.5 motion-safe:animate-status-pulse rounded-full bg-success"
        />
      ) : null}
      {stateWords[props.state] ?? props.state}
    </span>
  );
}

export function ConductedRun(props: {
  environmentId: EnvironmentId;
  entry: RunEntry;
  snapshot: Snapshot | null;
  threadTitle: string;
  onLeave: () => void;
}) {
  const { entry } = props;
  const view = useRunView(entry.ticket, 3000);
  const live = entry.state === "running" || entry.state === "waiting";
  const now = useNow(live);
  const navigate = useNavigate();
  const open = (threadId: string) => {
    props.onLeave();
    void navigate({
      to: "/$environmentId/$threadId",
      params: { environmentId: props.environmentId, threadId },
    });
  };
  if (view === null) return <p className="p-6 text-sm text-muted-foreground">Loading the run…</p>;
  const orchestration = findOrchestration(props.snapshot, entry.orchestration);
  const until = live ? now : view.updatedAt;
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
      <RunHeader
        name={orchestration?.name ?? "Orchestra"}
        view={view}
        title={props.threadTitle}
        until={until}
        {...(view.thread === undefined ? {} : { onOpen: () => open(view.thread ?? "") })}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="rounded-xl border bg-muted/20 p-1 lg:self-start">
          <AgentLineup
            environmentId={props.environmentId}
            agents={orchestration?.agents ?? []}
            current={workingRoles(entry)}
            chosen={usedModels(view.steps)}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <StepList
            environmentId={props.environmentId}
            ticket={view.ticket}
            steps={view.steps}
            until={until}
            onOpen={open}
          />
          <RunResult view={view} />
        </div>
      </div>
    </div>
  );
}

function RunHeader(props: {
  name: string;
  view: RunView;
  title: string;
  until: number;
  onOpen?: () => void;
}) {
  const { view } = props;
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card px-3 py-2">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          {props.name}
          <StateWord state={view.state} />
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {props.title +
            " · started " +
            new Date(view.startedAt).toLocaleString() +
            " · " +
            elapsed(view.startedAt, props.until)}
        </span>
      </span>
      {props.onOpen ? (
        <Button size="xs" variant="outline" onClick={props.onOpen}>
          <MessageSquareIcon />
          Open thread
        </Button>
      ) : null}
    </header>
  );
}

function StepList(props: {
  environmentId: EnvironmentId;
  ticket: string;
  steps: readonly RunStep[];
  until: number;
  onOpen: (threadId: string) => void;
}) {
  if (props.steps.length === 0)
    return <p className="text-sm text-muted-foreground">No agent has started yet.</p>;
  return (
    <ol aria-label="Steps of this run" className="flex flex-col gap-2">
      {props.steps.map((step) => (
        <StepRow
          key={step.step}
          environmentId={props.environmentId}
          ticket={props.ticket}
          step={step}
          until={props.until}
          onOpen={props.onOpen}
        />
      ))}
    </ol>
  );
}

function StepRow(props: {
  environmentId: EnvironmentId;
  ticket: string;
  step: RunStep;
  until: number;
  onOpen: (threadId: string) => void;
}) {
  const { step } = props;
  const asked = step.kind === "ask";
  const thread = step.thread;
  return (
    <li
      className={cn(
        "flex gap-3 rounded-xl border bg-card p-3",
        step.state === "running" && "border-success/40",
        step.state === "waiting" && "border-warning/40",
      )}
    >
      {asked ? (
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-muted text-muted-foreground"
        >
          <UserIcon className="size-3.5" />
        </span>
      ) : (
        <AgentAvatar name={agentName(step.title)} working={step.state === "running"} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 truncate text-sm font-medium">
            {asked ? "You · " + step.title : step.title}
          </span>
          <StateWord state={step.state} />
          <span className="ms-auto flex min-w-0 items-center gap-2">
            {step.model ? (
              <ModelBadge environmentId={props.environmentId} model={step.model} />
            ) : null}
            {thread === undefined ? null : (
              <Button size="xs" variant="ghost" onClick={() => props.onOpen(thread)}>
                <MessageSquareIcon />
                Open
              </Button>
            )}
          </span>
        </div>
        <StepTimes step={step} until={props.until} />
        <StepOutcome ticket={props.ticket} step={step} />
      </div>
    </li>
  );
}

function StepTimes(props: { step: RunStep; until: number }) {
  const { step } = props;
  const ended = step.endedAt;
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      {"Started " + new Date(step.startedAt).toLocaleTimeString()}
      {ended === undefined ? "" : " · ended " + new Date(ended).toLocaleTimeString()}
      {step.state === "stopped" ? "" : " · " + elapsed(step.startedAt, ended ?? props.until)}
    </span>
  );
}

const detailsSummary =
  "cursor-pointer text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";
const detailsText =
  "mt-1 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-2";

async function loadStepDetail(ticket: string, step: string) {
  const value: unknown = await fetch(stepDetailsPath(ticket), { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  return parseStepDetail(value, step);
}

function StepOutcome(props: { ticket: string; step: RunStep }) {
  const { note, text, kind } = props.step;
  if (kind === "agent")
    return (
      <div className="flex flex-col gap-1 text-xs">
        {note === undefined ? null : <span className="font-medium">{note}</span>}
        <AgentDetail ticket={props.ticket} step={props.step} />
      </div>
    );
  if (note === undefined && text === undefined) return null;
  return (
    <div className="flex flex-col gap-1 text-xs">
      {note === undefined ? null : <span className="font-medium">{note}</span>}
      {text === undefined ? null : (
        <details className="group/result">
          <summary className={detailsSummary}>Show the reason</summary>
          <p className={detailsText}>{text}</p>
        </details>
      )}
    </div>
  );
}

function AgentDetail(props: { ticket: string; step: RunStep }) {
  const { step } = props;
  const [detail, setDetail] = useState<StepDetail | null | undefined>(undefined);
  const latest = useRef(0);
  const ended = step.state === "done";
  const load = (event: SyntheticEvent<HTMLDetailsElement>) => {
    if (!event.currentTarget.open) return;
    const request = ++latest.current;
    void loadStepDetail(props.ticket, step.step).then((found) => {
      if (request === latest.current) setDetail(found);
    });
  };
  return (
    <details className="group/result" onToggle={load}>
      <summary className={detailsSummary}>
        {ended ? "Show its task and what it returned" : "Show its task"}
      </summary>
      {detail === undefined ? (
        <p className="mt-1 text-muted-foreground">Loading…</p>
      ) : (
        <StepDetailView detail={detail} fallback={step.text} />
      )}
    </details>
  );
}

function StepDetailView(props: { detail: StepDetail | null; fallback: string | undefined }) {
  const { detail, fallback } = props;
  if (detail === null)
    return <p className={detailsText}>{fallback ?? "This run did not keep the agent's task."}</p>;
  return (
    <div className="mt-1 flex flex-col gap-2">
      {detail.result === undefined ? null : (
        <dl className="flex flex-col gap-2">
          {resultFields(detail.result).map((field) => (
            <div key={field.label} className="flex flex-col gap-0.5">
              <dt className="font-medium">{field.label}</dt>
              <dd className={detailsText}>{field.text}</dd>
            </div>
          ))}
        </dl>
      )}
      {detail.task === undefined ? null : (
        <details>
          <summary className={detailsSummary}>Its task</summary>
          <pre className={cn(detailsText, "font-sans")}>{detail.task}</pre>
        </details>
      )}
    </div>
  );
}

function RunResult(props: { view: RunView }) {
  const { view } = props;
  if (view.state === "paused")
    return (
      <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs">
        Send a message in the original thread with Orchestra on to continue.
      </p>
    );
  if (view.state === "stopped")
    return (
      <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
        {view.reason ?? "The run stopped."}
      </p>
    );
  if (view.report === undefined && view.head === undefined) return null;
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-3">
      {view.report === undefined ? null : (
        <>
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Final report
          </span>
          <p className="whitespace-pre-wrap text-sm">{view.report}</p>
        </>
      )}
      {view.head === undefined ? null : (
        <span className="text-xs text-muted-foreground">
          {(view.branch === undefined ? "" : "Branch " + view.branch + " · ") +
            "commit " +
            view.head.slice(0, 12)}
        </span>
      )}
    </section>
  );
}
