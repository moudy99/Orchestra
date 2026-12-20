import type { EnvironmentId } from "@t3tools/contracts";
import {
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { toastManager } from "~/components/ui/toast";
import { AgentAvatar } from "./AgentLineup";
import { AgentModelPicker } from "./AgentModelPicker";
import {
  agentLabel,
  askedText,
  cleanNickname,
  defaultOrchestrationId,
  flowOf,
  maxNickname,
  renamed,
  withAgentModel,
  type Model,
  type Snapshot,
  type SnapshotAgent,
  type SnapshotOrchestration,
} from "./logic";
import { useAgentModels, useAgentNames, useDefaultOrchestration } from "./state";
import { ModelBadge } from "./ModelBadge";
import { OrchestraFlow } from "./OrchestraFlow";
import { useOrchestraDelete } from "./useOrchestraDelete";

const permissionWords: Readonly<Record<string, string>> = {
  "edit-and-commit": "Writes and commits code",
  "isolated-test": "Tests in its own copy",
  "read-only": "Reads only",
};

function morph(id: string): CSSProperties {
  return { viewTransitionName: "orchestra-" + id.replace(/[^a-zA-Z0-9_-]/g, "-") };
}

function withTransition(change: () => void) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("startViewTransition" in document)) return change();
  document.startViewTransition(() => flushSync(change));
}

function summaryOf(orchestration: SnapshotOrchestration) {
  const steps = flowOf(orchestration);
  const loops = steps.reduce((total, step) => total + step.loops.length, 0);
  return steps.length + " steps · " + loops + (loops === 1 ? " loop" : " loops");
}

export function OrchestraDefinitions(props: {
  environmentId: EnvironmentId;
  snapshot: Snapshot | null;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = (props.snapshot?.orchestrations ?? []).filter((item) => !item.archived);
  const open = shown.find((item) => item.id === openId);
  if (open)
    return (
      <DefinitionDetail
        environmentId={props.environmentId}
        orchestration={open}
        snapshot={props.snapshot}
        onBack={() => withTransition(() => setOpenId(null))}
      />
    );
  if (shown.length === 0)
    return (
      <p className="p-6 text-sm text-muted-foreground">
        No orchestrations yet. See How to add to create one.
      </p>
    );
  return (
    <div className="grid grid-cols-1 gap-3 p-1 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((item) => (
        <DefinitionCard
          key={item.id}
          environmentId={props.environmentId}
          orchestration={item}
          onOpen={() => withTransition(() => setOpenId(item.id))}
        />
      ))}
    </div>
  );
}

function DefinitionCard(props: {
  environmentId: EnvironmentId;
  orchestration: SnapshotOrchestration;
  onOpen: () => void;
}) {
  const { orchestration } = props;
  const models = [
    ...new Map(
      orchestration.agents.flatMap((agent) =>
        agent.model ? [[agent.model.instanceId + "/" + agent.model.model, agent.model]] : [],
      ),
    ).values(),
  ];
  return (
    <button
      type="button"
      onClick={props.onOpen}
      style={morph(orchestration.id)}
      className="group relative flex cursor-pointer flex-col gap-3 overflow-hidden rounded-2xl border bg-card p-4 text-start shadow-xs outline-none transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span className="absolute inset-x-0 top-0 h-1 bg-primary/60 opacity-70 transition-opacity group-hover:opacity-100" />
      <DefinitionTitle orchestration={orchestration} />
      <span className="flex -space-x-1.5">
        {orchestration.agents.slice(0, 7).map((agent) => (
          <span key={agent.role} className="rounded-full ring-2 ring-card">
            <AgentAvatar name={agent.nickname ?? agent.name} />
          </span>
        ))}
        {orchestration.agents.length > 7 ? (
          <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] ring-2 ring-card">
            +{orchestration.agents.length - 7}
          </span>
        ) : null}
      </span>
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        {models.slice(0, 3).map((model) => (
          <ModelBadge
            key={model.instanceId + model.model}
            environmentId={props.environmentId}
            model={model}
          />
        ))}
      </span>
      <span className="mt-auto flex items-center gap-1.5 border-t pt-2.5 text-xs text-muted-foreground">
        <RotateCcwIcon className="size-3" />
        {summaryOf(orchestration)}
      </span>
    </button>
  );
}

function DefinitionTitle(props: { orchestration: SnapshotOrchestration; large?: boolean }) {
  const { orchestration } = props;
  return (
    <span className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
        <WorkflowIcon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={props.large ? "truncate text-lg font-semibold" : "truncate font-medium"}>
          {orchestration.name}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {(orchestration.starter ? "Starter · " : "") +
            orchestration.agents.length +
            " agents · revision " +
            orchestration.revision}
        </span>
      </span>
    </span>
  );
}

function DefinitionDetail(props: {
  environmentId: EnvironmentId;
  orchestration: SnapshotOrchestration;
  snapshot: Snapshot | null;
  onBack: () => void;
}) {
  const { orchestration } = props;
  return (
    <div className="flex flex-col gap-4 p-1">
      <div className="flex items-center gap-3">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="All orchestrations"
          onClick={props.onBack}
        >
          <ArrowLeftIcon />
        </Button>
        <div style={morph(orchestration.id)} className="min-w-0 flex-1">
          <DefinitionTitle orchestration={orchestration} large />
        </div>
        {orchestration.damaged ? null : (
          <DefaultToggle id={orchestration.id} snapshot={props.snapshot} />
        )}
        {orchestration.starter ? null : (
          <DeleteButton orchestration={orchestration} onDeleted={props.onBack} />
        )}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheckIcon className="size-3.5 shrink-0" />
        {askedText(orchestration)}
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
        <section aria-label="Route" className="rounded-2xl border bg-muted/20 p-4">
          <OrchestraFlow environmentId={props.environmentId} orchestration={orchestration} />
        </section>
        <AgentDetails
          environmentId={props.environmentId}
          orchestrationId={orchestration.id}
          agents={orchestration.agents}
        />
      </div>
    </div>
  );
}

const deleteErrors = {
  unavailable: "Nothing was run: T3 Code could not open a terminal on this machine.",
  failed: "The library did not change within 15 seconds.",
};

function DeleteButton(props: { orchestration: SnapshotOrchestration; onDeleted: () => void }) {
  const { id, name } = props.orchestration;
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fallback, setFallback] = useDefaultOrchestration();
  const remove = useOrchestraDelete();
  const confirm = async () => {
    setDeleting(true);
    const outcome = await remove(id).catch(() => "failed" as const);
    setDeleting(false);
    setAsking(false);
    if (outcome === "done") {
      if (fallback === id) setFallback("dev-squad");
      toastManager.add({ type: "success", title: "Deleted " + name });
      return props.onDeleted();
    }
    toastManager.add({
      type: "error",
      title: "Could not delete " + name,
      description: deleteErrors[outcome] + " Run orchestra-lib archive " + id + " yourself.",
    });
  };
  return (
    <>
      <Button size="xs" variant="destructive-outline" onClick={() => setAsking(true)}>
        <Trash2Icon />
        Delete
      </Button>
      <AlertDialog open={asking} onOpenChange={(open) => !deleting && setAsking(open)}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{'Delete "' + name + '"?'}</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves the Orchestra menu and this page. A run that already started keeps going. To
              bring it back, run orchestra-lib restore {id}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose disabled={deleting} render={<Button variant="outline" />}>
              Cancel
            </AlertDialogClose>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirm()}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}

function DefaultToggle(props: { id: string; snapshot: Snapshot | null }) {
  const [fallback, setFallback] = useDefaultOrchestration();
  const isDefault = defaultOrchestrationId(props.snapshot, fallback) === props.id;
  return (
    <Button
      size="xs"
      variant="outline"
      aria-pressed={isDefault}
      onClick={() => setFallback(props.id)}
    >
      {isDefault ? <CheckIcon aria-hidden /> : null}
      {isDefault ? "Default" : "Use as default"}
    </Button>
  );
}

function AgentModelField(props: {
  environmentId: EnvironmentId;
  orchestrationId: string;
  agent: SnapshotAgent;
}) {
  const { agent } = props;
  const [, setModels] = useAgentModels();
  const set = (next: Model | null) =>
    setModels((all) => withAgentModel(all, props.orchestrationId, agent.role, next));
  return (
    <span className="flex min-w-0 items-center justify-between gap-2">
      <AgentModelPicker
        environmentId={props.environmentId}
        agentName={agentLabel(agent)}
        model={agent.model}
        onChange={set}
      />
      <Button
        size="xs"
        variant="ghost"
        disabled={agent.defined === undefined}
        aria-label={"Reset the " + agent.name + "'s model"}
        onClick={() => set(null)}
      >
        Reset
      </Button>
    </span>
  );
}

function NicknameField(props: { orchestrationId: string; agent: SnapshotAgent }) {
  const { agent } = props;
  const [, setNames] = useAgentNames();
  const [editing, setEditing] = useState(false);
  const cancelled = useRef(false);
  const returnFocus = useRef(false);
  const pencil = useRef<HTMLButtonElement>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- moves focus back to the rename button after a keyboard edit
  useEffect(() => {
    if (editing || !returnFocus.current) return;
    returnFocus.current = false;
    pencil.current?.focus();
  }, [editing]);
  const finish = (text: string) => {
    setEditing(false);
    if (cancelled.current || cleanNickname(text) === (agent.nickname ?? "")) return;
    setNames((names) => renamed(names, props.orchestrationId, agent.role, text));
  };
  if (editing)
    return (
      <input
        autoFocus
        defaultValue={agent.nickname ?? ""}
        maxLength={maxNickname}
        placeholder="Add a name"
        aria-label={"Name for the " + agent.name}
        className="h-7 w-full rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onBlur={(event) => finish(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key !== "Enter" && event.key !== "Escape") return;
          if (event.key === "Escape") {
            event.stopPropagation();
            cancelled.current = true;
          }
          returnFocus.current = true;
          event.currentTarget.blur();
        }}
      />
    );
  return (
    <span className="flex min-w-0 items-center gap-2">
      <AgentAvatar name={agent.nickname ?? agent.name} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {agent.nickname ?? agent.name}
      </span>
      <Button
        ref={pencil}
        size="icon-xs"
        variant="ghost"
        aria-label={"Rename the " + agent.name}
        onClick={() => {
          cancelled.current = false;
          setEditing(true);
        }}
      >
        <PencilIcon />
      </Button>
    </span>
  );
}

function AgentDetails(props: {
  environmentId: EnvironmentId;
  orchestrationId: string;
  agents: readonly SnapshotAgent[];
}) {
  return (
    <section aria-label="Agents" className="flex flex-col gap-2">
      {props.agents.map((agent, index) => (
        <div
          key={agent.role}
          style={{ transitionDelay: index * 40 + "ms" }}
          className="flex flex-col gap-1.5 rounded-xl border bg-card p-3 transition duration-500 starting:translate-x-2 starting:opacity-0 motion-reduce:transition-none"
        >
          <NicknameField orchestrationId={props.orchestrationId} agent={agent} />
          <span className="text-xs text-muted-foreground">
            {(agent.nickname ? agent.name + " · " : "") +
              (permissionWords[agent.permission] ?? agent.permission)}
          </span>
          <AgentModelField
            environmentId={props.environmentId}
            orchestrationId={props.orchestrationId}
            agent={agent}
          />
          {agent.skills.length > 0 ? (
            <span className="flex flex-wrap gap-1">
              {agent.skills.map((skill) => (
                <span key={skill} className="rounded-md bg-muted px-1.5 py-0.5 text-[10px]">
                  {skill}
                </span>
              ))}
            </span>
          ) : null}
        </div>
      ))}
    </section>
  );
}
