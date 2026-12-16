import type { EnvironmentId } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { MessageSquareIcon, UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { AgentAvatar, AgentLineup } from "./AgentLineup";
import { findOrchestration, type Snapshot } from "./logic";
import { ModelBadge } from "./ModelBadge";
import {
  agentName,
  elapsed,
  usedModels,
  workingRoles,
  type RunEntry,
  type RunStep,
  type RunView,
} from "./runs";
import { useRunView } from "./state";

const stateWords: Readonly<Record<string, string>> = {
  running: "Working",
  waiting: "Waiting for you",
  completed: "Completed",
  stopped: "Stopped",
  done: "Done",
  failed: "Failed",
  answered: "Answered",
};

const stateTones: Readonly<Record<string, string>> = {
  running: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  waiting: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  completed: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  done: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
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
        <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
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
        step.state === "running" && "border-emerald-500/40",
        step.state === "waiting" && "border-amber-500/40",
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
        <StepOutcome step={step} />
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

function StepOutcome(props: { step: RunStep }) {
  const { note, text } = props.step;
  if (note === undefined && text === undefined) return null;
  return (
    <div className="flex flex-col gap-1 text-xs">
      {note === undefined ? null : <span className="font-medium">{note}</span>}
      {text === undefined ? null : (
        <details className="group/result">
          <summary className="cursor-pointer text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Show what it returned
          </summary>
          <p className="mt-1 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-2">
            {text}
          </p>
        </details>
      )}
    </div>
  );
}

function RunResult(props: { view: RunView }) {
  const { view } = props;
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
