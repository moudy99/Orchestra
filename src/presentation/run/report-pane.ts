import type { ReportView } from "../../application/read-report.ts";

export type ReportPane = Readonly<{
  projectId: string;
  generation: number;
  trail: readonly ReportView[];
  notice?: Exclude<ReportView["availability"], "verified">;
}>;
export type PaneEvent =
  | Readonly<{ type: "opened"; projectId: string; generation: number; view: ReportView }>
  | Readonly<{ type: "project"; projectId: string }>;

export function openPane(projectId: string): ReportPane {
  return { projectId, generation: 0, trail: [] };
}

function cleared(pane: ReportPane, notice?: ReportPane["notice"]): ReportPane {
  const next = { projectId: pane.projectId, generation: pane.generation + 1, trail: [] };
  return notice ? { ...next, notice } : next;
}

export function reducePane(pane: ReportPane, event: PaneEvent): ReportPane {
  if (event.type === "project")
    return { projectId: event.projectId, generation: pane.generation + 1, trail: [] };
  if (event.projectId !== pane.projectId || event.generation !== pane.generation) return pane;
  const { view } = event;
  if (view.availability === "unavailable") return cleared(pane, "unavailable");
  if (view.availability !== "verified") return { ...pane, notice: view.availability };
  if (view.projectId !== pane.projectId) return cleared(pane);
  return { projectId: pane.projectId, generation: pane.generation, trail: [...pane.trail, view] };
}
