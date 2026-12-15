import { UsersIcon } from "lucide-react";
import { cn } from "~/lib/utils";
import type { SnapshotAgent } from "./logic";
import { ModelBadge } from "./ModelBadge";

const words: Readonly<Record<string, string>> = {
  "writes-code": "writes code",
  tests: "tests",
  reads: "reads",
};

export function AgentLineup(props: {
  environmentId: string;
  agents: readonly SnapshotAgent[];
  currentNode?: string | null;
  nodeOf?: (role: string) => string | null;
}) {
  return (
    <ul className="flex flex-col gap-1.5">
      {props.agents.map((agent) => {
        const node = props.nodeOf?.(agent.role) ?? null;
        const current =
          props.currentNode !== null &&
          props.currentNode !== undefined &&
          node === props.currentNode;
        return (
          <li
            key={agent.role}
            className={cn("flex items-center gap-2 rounded px-1.5 py-1", current && "bg-accent/40")}
          >
            {current ? <UsersIcon className="size-3 shrink-0" aria-label="working now" /> : null}
            <span className="text-xs font-medium">{agent.name}</span>
            <span className="text-xs opacity-60">
              {words[agent.permission] ?? agent.permission}
            </span>
            <span className="ml-auto">
              <ModelBadge environmentId={props.environmentId} model={agent.model} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
