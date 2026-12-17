import type { EnvironmentId } from "@t3tools/contracts";
import { cn } from "~/lib/utils";
import { AgentModelPicker } from "./AgentModelPicker";
import { agentLabel, initials, type Model, type SnapshotAgent } from "./logic";
import { ModelBadge } from "./ModelBadge";

const words: Readonly<Record<string, string>> = {
  "edit-and-commit": "writes code",
  "isolated-test": "tests",
  "read-only": "reads",
};

export function AgentAvatar(props: { name: string; working?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
        props.working
          ? "border-success/50 bg-success/15 text-success-foreground"
          : "border-border bg-muted text-muted-foreground",
        props.className,
      )}
    >
      {initials(props.name)}
      {props.working ? (
        <span className="absolute -right-0.5 -top-0.5 size-2 motion-safe:animate-status-pulse rounded-full bg-success" />
      ) : null}
    </span>
  );
}

export function AgentLineup(props: {
  environmentId: EnvironmentId;
  agents: readonly SnapshotAgent[];
  current?: readonly string[];
  chosen?: Readonly<Record<string, Model | null>>;
  onModelChange?: (role: string, model: Model) => void;
}) {
  if (props.agents.length === 0)
    return <p className="px-2 py-3 text-xs text-muted-foreground">No agents to show.</p>;
  const change = props.onModelChange;
  return (
    <ul className="flex flex-col gap-0.5">
      {props.agents.map((agent) => (
        <AgentRow
          key={agent.role}
          environmentId={props.environmentId}
          agent={agent}
          working={props.current?.includes(agent.role) === true}
          model={
            props.chosen && Object.hasOwn(props.chosen, agent.role)
              ? (props.chosen[agent.role] ?? null)
              : agent.model
          }
          {...(change ? { onModelChange: (next: Model) => change(agent.role, next) } : {})}
        />
      ))}
    </ul>
  );
}

function AgentRow(props: {
  environmentId: EnvironmentId;
  agent: SnapshotAgent;
  working: boolean;
  model: Model | null;
  onModelChange?: (model: Model) => void;
}) {
  const { agent, working } = props;
  return (
    <li
      className={cn(
        "flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors",
        working ? "bg-success/8" : "hover:bg-accent/50",
      )}
    >
      <AgentAvatar name={agent.nickname ?? agent.name} working={working} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-xs font-medium">{agentLabel(agent)}</span>
        <span className="truncate text-[11px] text-muted-foreground">
          {working ? "working now" : (words[agent.permission] ?? agent.permission)}
        </span>
      </span>
      <span className="flex min-w-0 max-w-[60%] justify-end">
        {props.onModelChange ? (
          <AgentModelPicker
            environmentId={props.environmentId}
            agentName={agentLabel(agent)}
            model={props.model}
            onChange={props.onModelChange}
          />
        ) : (
          <ModelBadge environmentId={props.environmentId} model={props.model} />
        )}
      </span>
    </li>
  );
}
