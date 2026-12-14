import type { ReportView } from "../../application/read-report.ts";

export type ReportPane = Readonly<{
  projectId: string;
  trail: readonly ReportView[];
  notice?: Exclude<ReportView["availability"], "verified">;
}>;
export type PaneEvent =
  | Readonly<{ type: "opened"; projectId: string; view: ReportView }>
  | Readonly<{ type: "project"; projectId: string }>;

export function reducePane(pane: ReportPane, event: PaneEvent): ReportPane {
  if (event.type === "project" || event.projectId !== pane.projectId)
    return { projectId: event.projectId, trail: [] };
  const { view } = event;
  if (view.availability === "unavailable")
    return { projectId: pane.projectId, trail: [], notice: "unavailable" };
  if (view.availability !== "verified")
    return { projectId: pane.projectId, trail: pane.trail, notice: view.availability };
  if (view.projectId !== pane.projectId) return { projectId: pane.projectId, trail: [] };
  return { projectId: pane.projectId, trail: [...pane.trail, view] };
}
