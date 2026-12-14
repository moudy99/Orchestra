import type { WorkflowSnapshot } from "../../application/views.ts";

export type WorkflowSelection = Readonly<{ pinned?: string; layout: "graph" | "list" }>;

export function pinVisit(selection: WorkflowSelection, visitId: string | undefined) {
  const { pinned, ...rest } = selection;
  return visitId ? { ...rest, pinned: visitId } : rest;
}

export function switchLayout(selection: WorkflowSelection, layout: WorkflowSelection["layout"]) {
  return { ...selection, layout };
}

export function selectedVisit(snapshot: WorkflowSnapshot, selection: WorkflowSelection) {
  const pinned = snapshot.visits.find((visit) => visit.visitId === selection.pinned);
  return pinned ?? snapshot.visits.find((visit) => visit.visitId === snapshot.current);
}
