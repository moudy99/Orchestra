import type { EnvironmentId } from "@t3tools/contracts";
import { ArrowUpRightIcon } from "lucide-react";
import { useState } from "react";
import { ComposerControl } from "~/components/chat/ComposerControl";
import { Button } from "~/components/ui/button";
import { Dialog, DialogPopup, DialogTitle, DialogTrigger } from "~/components/ui/dialog";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { Switch } from "~/components/ui/switch";
import { cn } from "~/lib/utils";
import { AgentLineup } from "./AgentLineup";
import {
  findOrchestration,
  type Model,
  type SnapshotOrchestration,
  type ThreadEntry,
} from "./logic";
import { RouteStrip, RunRow } from "./OrchestraMenuRun";
import { OrchestraLogo } from "./OrchestraLogo";
import { OrchestraWindow, type WindowTab } from "./OrchestraWindow";
import { SingingLogo } from "./SingingLogo";
import { useStopOrphanedRun } from "./useOrphanedRun";
import {
  activityOf,
  threadLive,
  threadRun,
  workingRoles,
  type Activity,
  type RunView,
} from "./runs";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useRunIndex,
  useRunView,
  useThreadOrchestration,
} from "./state";

export type SwitchContext = Readonly<{
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
  phase?: string;
}>;

function withModel(
  entry: ThreadEntry | null,
  chosen: SnapshotOrchestration,
  role: string,
  model: Model,
): ThreadEntry {
  const same = entry?.orchestration === chosen.id ? entry : null;
  return {
    ...(same ?? { orchestration: chosen.id, revision: chosen.revision }),
    models: { ...same?.models, [role]: model },
  };
}

function useSwitchState(ctx: SwitchContext) {
  const { environmentId, activeThreadId, draftId } = ctx;
  const [enabled, setEnabled] = useOrchestraEnabled(environmentId, activeThreadId ?? draftId);
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(environmentId, activeThreadId ?? draftId);
  const library = useLibrary(30_000);
  const run = threadRun(useRunIndex(4000), activeThreadId, thread?.ticket);
  useStopOrphanedRun(environmentId, activeThreadId, run);
  const chosenId = thread?.orchestration ?? fallback;
  const found = findOrchestration(library.snapshot, chosenId);
  const chosen = found?.archived ? null : found;
  const choose = (id: string) => {
    const picked = findOrchestration(library.snapshot, id);
    if (!picked) return;
    setThread({ orchestration: picked.id, revision: picked.revision });
    setEnabled(true);
  };
  const changeModel = (role: string, model: Model) => {
    if (chosen) setThread((current) => withModel(current, chosen, role, model));
  };
  return {
    activity: activityOf(run),
    enabled,
    setEnabled,
    thread,
    library,
    run,
    chosen,
    choose,
    changeModel,
    missing: library.snapshot !== null && chosenId !== null && chosen === null,
    locked: threadLive(run, enabled ? ctx.phase : undefined),
    working: workingRoles(run),
    options: (library.snapshot?.orchestrations ?? []).filter(
      (item) => !item.archived && !item.damaged,
    ),
  };
}

export function OrchestraSwitch(props: { ctx: SwitchContext }) {
  const state = useSwitchState(props.ctx);
  const [open, setOpen] = useState(false);
  const [windowTab, setWindowTab] = useState<WindowTab | null>(null);
  const show = (tab: WindowTab) => {
    setOpen(false);
    setWindowTab(tab);
  };
  const label = state.enabled ? (state.chosen?.name ?? "Orchestra") : "Orchestra";
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <SwitchTrigger
          key={props.ctx.activeThreadId ?? props.ctx.draftId}
          enabled={state.enabled}
          label={label}
          activity={state.activity}
        />
        <DialogPopup className="overflow-hidden sm:max-w-md">
          <SwitchPanel state={state} ctx={props.ctx} onShow={show} />
        </DialogPopup>
      </Dialog>
      <OrchestraWindow
        open={windowTab !== null}
        onOpenChange={(next) => {
          if (!next) setWindowTab(null);
        }}
        environmentId={props.ctx.environmentId}
        snapshot={state.library.snapshot}
        {...(windowTab === null ? {} : { tab: windowTab })}
        thread={state.run === null ? null : { ticket: state.run.ticket }}
      />
    </>
  );
}

type SwitchState = ReturnType<typeof useSwitchState>;

function SwitchPanel(props: {
  state: SwitchState;
  ctx: SwitchContext;
  onShow: (tab: WindowTab) => void;
}) {
  const { state, ctx } = props;
  const read = useRunView(state.run?.ticket ?? null, 4000);
  const view = read !== null && read.orchestration === state.chosen?.id ? read : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SwitchHeader enabled={state.enabled} live={state.locked} />
      <SwitchWarnings error={state.library.error} missing={state.missing} />
      {state.run === null ? null : (
        <RunRow
          environmentId={ctx.environmentId}
          run={state.run}
          view={read}
          onOpen={() => props.onShow("runs")}
        />
      )}
      <SwitchBody state={state} ctx={ctx} view={view} />
      <SwitchFooter enabled={state.enabled} onChange={state.setEnabled} onShow={props.onShow} />
    </div>
  );
}

function SwitchBody(props: { state: SwitchState; ctx: SwitchContext; view: RunView | null }) {
  const { state, ctx } = props;
  const editable = !state.locked && state.chosen !== null;
  const shownModels = state.thread?.models;
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border-t px-3 py-3 transition-opacity",
        !state.enabled && "opacity-60",
      )}
    >
      <OrchestrationSelect
        options={state.options}
        value={state.chosen?.id ?? ""}
        locked={state.locked}
        onChange={state.choose}
      />
      <div className="h-12 overflow-y-auto">
        <RouteStrip route={state.chosen?.route ?? []} view={props.view} />
      </div>
      <section className="flex flex-col gap-1">
        <SectionLabel>{state.locked ? "Team in this run" : "Team"}</SectionLabel>
        <div className="-mx-1 h-52 overflow-y-auto">
          <AgentLineup
            environmentId={ctx.environmentId}
            agents={state.chosen?.agents ?? []}
            current={state.working}
            {...(shownModels ? { chosen: shownModels } : {})}
            {...(editable ? { onModelChange: state.changeModel } : {})}
          />
        </div>
      </section>
      <span className="text-[11px] text-muted-foreground">
        The composer's model runs the orchestration.
      </span>
    </div>
  );
}

function SectionLabel(props: { children: string }) {
  return <span className="text-[11px] font-medium text-muted-foreground">{props.children}</span>;
}

function headerWords(enabled: boolean, live: boolean) {
  if (!enabled) return "Off. Messages go to this thread's agent.";
  return live ? "A team run is in progress here." : "Your next message starts a team run.";
}

function SwitchHeader(props: { enabled: boolean; live: boolean }) {
  return (
    <div className="flex items-center gap-3 px-3 py-3 pe-12">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-card">
        <OrchestraLogo
          className={cn(
            "size-6 transition-[filter,opacity] duration-500",
            !props.enabled && "opacity-60 grayscale",
          )}
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <DialogTitle className="text-sm">Orchestra</DialogTitle>
        <span className="truncate text-xs text-muted-foreground">
          {headerWords(props.enabled, props.live)}
        </span>
      </div>
    </div>
  );
}

function OrchestrationSelect(props: {
  options: readonly SnapshotOrchestration[];
  value: string;
  locked: boolean;
  onChange: (id: string) => void;
}) {
  const chosen = props.options.find((item) => item.id === props.value);
  return (
    <section className="flex flex-col gap-1">
      <SectionLabel>{props.locked ? "Orchestration in use" : "Orchestration"}</SectionLabel>
      <Select
        value={props.value}
        disabled={props.locked}
        onValueChange={(value) => {
          if (typeof value === "string") props.onChange(value);
        }}
      >
        <SelectTrigger size="sm" className="w-full" aria-label="Orchestration for this thread">
          <SelectValue>
            {chosen ? <OptionLabel item={chosen} /> : "Choose an orchestration"}
          </SelectValue>
        </SelectTrigger>
        <SelectPopup
          alignItemWithTrigger={false}
          className="max-h-[min(16rem,var(--available-height))]"
        >
          {props.options.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              <OptionLabel item={item} />
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </section>
  );
}

function OptionLabel(props: { item: SnapshotOrchestration }) {
  const count = props.item.agents.length;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="min-w-0 flex-1 truncate">{props.item.name}</span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {count + (count === 1 ? " agent" : " agents")}
      </span>
    </span>
  );
}

function SwitchFooter(props: {
  enabled: boolean;
  onChange: (value: boolean) => void;
  onShow: (tab: WindowTab) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <SingingLogo enabled={props.enabled} className="size-5" />
        <Switch
          aria-label="Use Orchestra in this thread"
          checked={props.enabled}
          onCheckedChange={(value: boolean) => props.onChange(value)}
        />
        <span
          className={cn(
            "text-xs font-medium transition-colors duration-300",
            props.enabled ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {props.enabled ? "On" : "Off"}
        </span>
      </div>
      <Button size="xs" variant="ghost" onClick={() => props.onShow("runs")}>
        Open Orchestra
        <ArrowUpRightIcon />
      </Button>
    </div>
  );
}

const activityWords: Readonly<Record<string, string>> = {
  working: " · an agent is working",
  waiting: " · waiting for you",
};

function ActivityDot(props: { activity: Activity }) {
  if (props.activity === null) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        props.activity === "working" ? "motion-safe:animate-status-pulse bg-success" : "bg-warning",
      )}
    />
  );
}

function SwitchTrigger(props: { enabled: boolean; label: string; activity: Activity }) {
  const { enabled, label } = props;
  const words = props.activity === null ? "" : activityWords[props.activity];
  return (
    <SharedTooltipTrigger
      render={<span className="flex shrink-0" />}
      label={(enabled ? "Orchestra is on" : "Orchestra is off") + words}
    >
      <DialogTrigger
        render={
          <ComposerControl
            size="xs"
            aria-pressed={enabled}
            aria-label={enabled ? "Orchestra is on: " + label : "Orchestra is off"}
            className={cn(
              "transition-[background-color,border-color,color,box-shadow] duration-300",
              enabled &&
                "border-primary/50 font-medium text-foreground shadow-[0_0_0_3px] shadow-primary/12 aria-pressed:bg-primary/12 aria-pressed:text-foreground aria-pressed:hover:bg-primary/20 dark:text-foreground",
            )}
          />
        }
      >
        <SingingLogo enabled={enabled} />
        <span data-composer-control-label>
          {label}
          {enabled ? null : <span className="text-muted-foreground"> (off)</span>}
        </span>
        <ActivityDot activity={props.activity} />
      </DialogTrigger>
    </SharedTooltipTrigger>
  );
}

function SwitchWarnings(props: { error: string | null; missing: boolean }) {
  if (props.error === null && !props.missing) return null;
  return (
    <p className="border-t bg-destructive/5 px-3 py-2 text-xs text-destructive">
      {props.error ?? "The chosen orchestration is no longer in the library. Choose another one."}
    </p>
  );
}
