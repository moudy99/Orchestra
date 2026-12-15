import type { SnapshotOrchestration } from "./logic";
import { routeRows } from "./logic";

export function RouteView(props: { orchestration: SnapshotOrchestration | null }) {
  const rows = routeRows(props.orchestration);
  if (rows.length === 0)
    return <p className="text-xs opacity-70">This orchestration has no route.</p>;
  return (
    <ol className="flex flex-col gap-1.5">
      {rows.map((row) => (
        <li key={row.node} className="rounded border border-border px-2 py-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{row.label}</span>
            <span className="text-xs opacity-60">{row.kind}</span>
            <span className="ml-auto text-xs opacity-70">{row.agents.join(", ")}</span>
          </div>
          {row.edges.length === 0 ? null : (
            <ul className="pt-1 text-xs opacity-70">
              {row.edges.map((edge) => (
                <li key={edge.outcome + edge.to}>
                  {edge.outcome} → {edge.to}
                  {edge.repeat === undefined ? "" : " (repeat " + edge.repeat}
                  {edge.limit === undefined ? "" : ", at most " + edge.limit}
                  {edge.repeat === undefined ? "" : ")"}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
