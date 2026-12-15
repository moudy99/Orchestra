import type { EnvironmentId } from "@t3tools/contracts";
import { useState } from "react";
import type { SnapshotOrchestration } from "./logic";
import { limitsRows } from "./logic";
import { OrchestrationHistory } from "./OrchestrationHistory";
import { RouteView } from "./RouteView";

const tabs = ["route", "limits", "history"] as const;

export function OrchestrationDetails(props: {
  environmentId: EnvironmentId;
  orchestration: SnapshotOrchestration | null;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("route");
  if (props.orchestration === null)
    return <p className="text-xs opacity-70">Choose an orchestration.</p>;
  const rows = limitsRows(props.orchestration);
  const updated = props.orchestration.updatedAt;
  return (
    <div className="flex flex-col gap-2">
      <p className="px-2 text-xs opacity-70">
        {"revision " + props.orchestration.revision + (updated ? " · updated " + updated : "")}
      </p>
      <div role="tablist" className="flex gap-1 px-2">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            className={"rounded px-2 py-1 text-xs " + (tab === name ? "bg-accent" : "opacity-70")}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "route" ? <RouteView orchestration={props.orchestration} /> : null}
      {tab === "limits" && rows.length === 0 ? (
        <p className="px-2 text-xs opacity-70">This orchestration sets no limits.</p>
      ) : null}
      {tab === "limits" && rows.length > 0 ? (
        <ul className="px-2 text-xs">
          {rows.map((row) => (
            <li key={row.key}>
              {row.key} · {row.kind} · {row.value}
            </li>
          ))}
        </ul>
      ) : null}
      {tab === "history" ? (
        <OrchestrationHistory
          environmentId={props.environmentId}
          orchestrationId={props.orchestration.id}
        />
      ) : null}
    </div>
  );
}
