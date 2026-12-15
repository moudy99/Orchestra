import type { EnvironmentId } from "@t3tools/contracts";
import { ChevronRightIcon } from "lucide-react";
import type { SnapshotOrchestration } from "./logic";
import { ModelBadge } from "./ModelBadge";

export function OrchestrationCard(props: {
  environmentId: EnvironmentId;
  orchestration: SnapshotOrchestration;
  isDefault: boolean;
  muted?: boolean;
  onOpen: () => void;
}) {
  const agents = props.orchestration.agents;
  const words = [
    props.isDefault ? "Default" : null,
    props.orchestration.starter ? "Starter" : null,
    agents.length + (agents.length === 1 ? " agent" : " agents"),
    props.orchestration.approval === "follow-thread" ? "Approval follows the thread" : null,
  ].filter((word): word is string => word !== null);
  return (
    <button
      type="button"
      onClick={props.onOpen}
      className={
        "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-accent/50" +
        (props.muted ? " opacity-64" : "")
      }
    >
      <span className="text-sm font-medium">{props.orchestration.name}</span>
      <span className="text-xs opacity-70">{words.join(" · ")}</span>
      <span className="ml-auto flex items-center gap-1">
        {agents.slice(0, 4).map((agent) => (
          <ModelBadge
            key={agent.role}
            environmentId={props.environmentId}
            model={agent.model}
            fallbackName={agent.name}
          />
        ))}
      </span>
      <ChevronRightIcon className="size-3.5 shrink-0 opacity-60" />
    </button>
  );
}
