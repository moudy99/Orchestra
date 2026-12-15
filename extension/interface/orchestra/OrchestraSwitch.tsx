import type { EnvironmentId } from "@t3tools/contracts";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { ShieldCheckIcon, UsersIcon, WorkflowIcon } from "lucide-react";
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
import { useWorkflowEnvironmentIds } from "~/components/workflows/useWorkflowEnvironmentIds";
import { cn } from "~/lib/utils";
import { AgentLineup } from "./AgentLineup";
import {
  currentNode,
  findOrchestration,
  rolesAt,
  type Model,
  type SnapshotOrchestration,
  type ThreadEntry,
} from "./logic";
import { OrchestraRunDialog } from "./OrchestraRunDialog";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useThreadOrchestration,
} from "./state";
import { useThreadRun } from "./useThreadRun";
import { rememberWorkflowsOrigin } from "./WorkflowsClose";

export type SwitchContext = Readonly<{
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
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
  const [enabled, setEnabled] = useOrchestraEnabled();
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(environmentId, activeThreadId ?? draftId);
  const library = useLibrary(30_000);
  const { run, detail } = useThreadRun(environmentId, activeThreadId, thread);
  const chosenId = thread?.orchestration ?? fallback;
  const chosen = findOrchestration(library.snapshot, chosenId);
  const choose = (id: string) => {
    const picked = findOrchestration(library.snapshot, id);
    if (picked) setThread({ orchestration: picked.id, revision: picked.revision });
  };
  const changeModel = (role: string, model: Model) => {
    if (chosen) setThread((current) => withModel(current, chosen, role, model));
  };
  return {
    enabled,
    setEnabled,
    thread,
    library,
    run,
    chosen,
    choose,
    changeModel,
    missing: library.snapshot !== null && chosenId !== null && chosen === null,
    locked: thread?.startedAt !== undefined,
    working: rolesAt(chosen, detail === null ? null : currentNode(detail)),
    options: (library.snapshot?.orchestrations ?? []).filter(
      (item) => !item.archived && !item.damaged,
    ),
  };
}

export function OrchestraSwitch(props: { ctx: SwitchContext }) {
  const state = useSwitchState(props.ctx);
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const label = state.enabled ? (state.chosen?.name ?? "Orchestra") : "Orchestra";
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <SwitchTrigger enabled={state.enabled} label={label} />
        <PopoverPopup
          side="top"
          align="start"
          className="w-[26rem] max-w-[calc(100vw-2rem)]"
          {...composerFloatingLayerProps}
        >
          <div className="flex flex-col gap-3 py-1">
            <SwitchHeader enabled={state.enabled} onChange={state.setEnabled} />
            <SwitchWarnings error={state.library.error} missing={state.missing} />
            <SwitchBody state={state} environmentId={props.ctx.environmentId} />
            <SwitchFooter
              environmentId={props.ctx.environmentId}
              runStatus={state.run?.status ?? null}
              onOpenRun={() => {
                setOpen(false);
                setDialog(true);
              }}
              onLeave={() => setOpen(false)}
            />
          </div>
        </PopoverPopup>
      </Popover>
      <OrchestraRunDialog
        open={dialog}
        onOpenChange={setDialog}
        environmentId={props.ctx.environmentId}
        threadId={props.ctx.activeThreadId}
        snapshot={state.library.snapshot}
        entry={state.thread}
      />
    </>
  );
}

function SwitchBody(props: {
  state: ReturnType<typeof useSwitchState>;
  environmentId: EnvironmentId;
}) {
  const { state } = props;
  const editable = !state.locked && state.chosen !== null;
  return (
    <div className={cn("flex flex-col gap-3 transition-opacity", !state.enabled && "opacity-60")}>
      <OrchestrationSelect
        options={state.options}
        value={state.chosen?.id ?? ""}
        locked={state.locked}
        onChange={state.choose}
      />
      <section className="flex flex-col gap-1">
        <SectionLabel>
          {state.locked ? "Agents in this run" : "Agents · pick a model for this thread"}
        </SectionLabel>
        <div className="max-h-72 overflow-y-auto rounded-lg border bg-muted/30 p-1">
          <AgentLineup
            environmentId={props.environmentId}
            agents={state.chosen?.agents ?? []}
            current={state.working}
            {...(state.thread?.models ? { chosen: state.thread.models } : {})}
            {...(editable ? { onModelChange: state.changeModel } : {})}
          />
        </div>
      </section>
      <ApprovalNote chosen={state.chosen} />
    </div>
  );
}

function SectionLabel(props: { children: string }) {
  return (
    <span className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      {props.children}
    </span>
  );
}

function SwitchHeader(props: { enabled: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 px-1">
      <span
        aria-hidden
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg border",
          props.enabled ? "border-primary/30 bg-primary/10 text-primary" : "bg-muted",
        )}
      >
        <UsersIcon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <PopoverTitle className="text-sm font-semibold">Orchestra</PopoverTitle>
        <span className="text-xs text-muted-foreground">
          {props.enabled
            ? "Your first message starts a team run"
            : "Off · messages go to this thread's agent"}
        </span>
      </div>
      <Switch
        aria-label="Use Orchestra for new threads"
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
  const name = props.options.find((item) => item.id === props.value)?.name;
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
          <SelectValue>{name ?? "Choose an orchestration"}</SelectValue>
        </SelectTrigger>
        <SelectPopup alignItemWithTrigger={false}>
          {props.options.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </section>
  );
}

function ApprovalNote(props: { chosen: SnapshotOrchestration | null }) {
  return (
    <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
      <ShieldCheckIcon className="size-3.5 shrink-0" />
      {props.chosen?.approval === "follow-thread"
        ? "Scope is approved automatically in Auto or Full access threads"
        : "You approve the scope before any code is written"}
    </p>
  );
}

function footerText(runStatus: string | null, reachable: boolean) {
  if (runStatus !== null) return "Run " + runStatus;
  return reachable ? "No run in this thread yet" : "Turn on Settings › Labs › Workflows";
}

function SwitchFooter(props: {
  environmentId: EnvironmentId;
  runStatus: string | null;
  onOpenRun: () => void;
  onLeave: () => void;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const reachable = useWorkflowEnvironmentIds().includes(props.environmentId);
  return (
    <div className="flex items-center justify-between gap-2 border-t px-1 pt-3">
      <span className="truncate text-xs text-muted-foreground">
        {footerText(props.runStatus, reachable)}
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        {reachable ? (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              props.onLeave();
              rememberWorkflowsOrigin(router.state.location.href);
              void navigate({ to: "/workflows" });
            }}
          >
            <WorkflowIcon />
            Open workflows
          </Button>
        ) : null}
        {props.runStatus === null ? null : (
          <Button size="xs" variant="outline" onClick={props.onOpenRun}>
            Open run
          </Button>
        )}
      </div>
    </div>
  );
}

function SwitchTrigger(props: { enabled: boolean; label: string }) {
  const { enabled, label } = props;
  return (
    <SharedTooltipTrigger
      render={<span className="flex shrink-0" />}
      label={enabled ? "Orchestra is on" : "Orchestra is off"}
    >
      <PopoverTrigger
        render={
          <ComposerControl
            size="xs"
            aria-pressed={enabled}
            aria-label={enabled ? "Orchestra is on: " + label : "Orchestra is off"}
            className={enabled ? "text-primary" : "opacity-64"}
          />
        }
      >
        <UsersIcon />
        <span data-composer-control-label>{label}</span>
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
