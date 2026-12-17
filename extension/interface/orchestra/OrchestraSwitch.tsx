import type { EnvironmentId } from "@t3tools/contracts";
import { WorkflowIcon } from "lucide-react";
import { useState } from "react";
import { ComposerControl } from "~/components/chat/ComposerControl";
import { composerFloatingLayerProps } from "~/components/chat/composerEventScope";
import { Button } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";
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
import { RouteStrip, RunCard } from "./OrchestraMenuRun";
import { OrchestraLogo } from "./OrchestraLogo";
import { OrchestraWindow, type WindowTab } from "./OrchestraWindow";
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
  const chosenId = thread?.orchestration ?? fallback;
  const found = findOrchestration(library.snapshot, chosenId);
  const chosen = found?.archived ? null : found;
  const choose = (id: string) => {
    const picked = findOrchestration(library.snapshot, id);
    if (picked) setThread({ orchestration: picked.id, revision: picked.revision });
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
      <Popover open={open} onOpenChange={setOpen}>
        <SwitchTrigger enabled={state.enabled} label={label} activity={state.activity} />
        <PopoverPopup
          side="top"
          align="start"
          className="w-[26rem] max-w-[calc(100vw-2rem)]"
          {...composerFloatingLayerProps}
        >
          <SwitchPanel state={state} ctx={props.ctx} onShow={show} />
        </PopoverPopup>
      </Popover>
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
    <div className="flex flex-col gap-3 py-1">
      <SwitchHeader enabled={state.enabled} live={state.locked} onChange={state.setEnabled} />
      <SwitchWarnings error={state.library.error} missing={state.missing} />
      {state.run === null ? null : (
        <RunCard
          environmentId={ctx.environmentId}
          run={state.run}
          view={read}
          onOpen={() => props.onShow("runs")}
        />
      )}
      <SwitchBody state={state} ctx={ctx} view={view} />
      <SwitchFooter onShow={props.onShow} />
    </div>
  );
}

function SwitchBody(props: { state: SwitchState; ctx: SwitchContext; view: RunView | null }) {
  const { state, ctx } = props;
  const editable = !state.locked && state.chosen !== null;
  const shownModels = state.thread?.models;
  return (
    <div className={cn("flex flex-col gap-3 transition-opacity", !state.enabled && "opacity-60")}>
      <section className="flex flex-col gap-2">
        <OrchestrationSelect
          options={state.options}
          value={state.chosen?.id ?? ""}
          locked={state.locked}
          onChange={state.choose}
        />
        <div className="h-14 overflow-y-auto">
          <RouteStrip route={state.chosen?.route ?? []} view={props.view} />
        </div>
      </section>
      <section className="flex flex-col gap-1">
        <SectionLabel>{state.locked ? "Team in this run" : "Team"}</SectionLabel>
        <div className="rounded-lg border">
          <div className="h-60 overflow-y-auto p-1">
            <AgentLineup
              environmentId={ctx.environmentId}
              agents={state.chosen?.agents ?? []}
              current={state.working}
              {...(shownModels ? { chosen: shownModels } : {})}
              {...(editable ? { onModelChange: state.changeModel } : {})}
            />
          </div>
        </div>
        <p className="px-1 text-xs text-muted-foreground">
          The model you select in the composer runs the orchestration.
        </p>
      </section>
    </div>
  );
}

function SectionLabel(props: { children: string }) {
  return <span className="px-1 text-xs font-medium text-muted-foreground">{props.children}</span>;
}

function headerWords(enabled: boolean, live: boolean) {
  if (!enabled) return "Off · messages go to this thread's agent";
  return live ? "A run is in progress in this thread" : "Your next message starts a team run";
}

function SwitchHeader(props: {
  enabled: boolean;
  live: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <PopoverTitle>Orchestra</PopoverTitle>
        <span className="text-xs text-muted-foreground">
          {headerWords(props.enabled, props.live)}
        </span>
      </div>
      <Switch
        aria-label="Use Orchestra in this thread"
        checked={props.enabled}
        onCheckedChange={(value: boolean) => props.onChange(value)}
      />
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

function SwitchFooter(props: { onShow: (tab: WindowTab) => void }) {
  return (
    <div className="flex justify-end border-t px-1 pt-3">
      <Button size="xs" variant="outline" onClick={() => props.onShow("runs")}>
        <WorkflowIcon />
        Open Orchestra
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
      <PopoverTrigger
        render={
          <ComposerControl
            size="xs"
            aria-pressed={enabled}
            aria-label={enabled ? "Orchestra is on: " + label : "Orchestra is off"}
          />
        }
      >
        <OrchestraLogo />
        <span data-composer-control-label>{label}</span>
        <ActivityDot activity={props.activity} />
      </PopoverTrigger>
    </SharedTooltipTrigger>
  );
}

function SwitchWarnings(props: { error: string | null; missing: boolean }) {
  if (props.error === null && !props.missing) return null;
  return (
    <p className="rounded-md border border-destructive/30 bg-destructive/5 px-2 py-1.5 text-xs text-destructive">
      {props.error ?? "The chosen orchestration is no longer in the library. Choose another one."}
    </p>
  );
}
