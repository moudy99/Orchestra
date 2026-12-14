import type { HistoryQuery } from "../../application/history.ts";

export type HistoryLocation = Readonly<{
  projectId: string;
  query: HistoryQuery;
  cursors: readonly string[];
  selectedRunId?: string;
}>;
export type HistoryNav = Readonly<{
  list: HistoryLocation;
  detail?: string;
  back: readonly HistoryLocation[];
}>;
export type NavEvent =
  | Readonly<{ type: "filter"; query: HistoryQuery }>
  | Readonly<{ type: "page"; cursor: string }>
  | Readonly<{ type: "open"; runId: string }>
  | Readonly<{ type: "back" }>
  | Readonly<{ type: "project"; projectId: string }>;

export function openHistory(projectId: string): HistoryNav {
  return { list: { projectId, query: {}, cursors: [] }, back: [] };
}

export function reduceNav(nav: HistoryNav, event: NavEvent): HistoryNav {
  switch (event.type) {
    case "filter":
      return { list: { ...nav.list, query: { ...event.query }, cursors: [] }, back: [] };
    case "page":
      return { ...nav, list: { ...nav.list, cursors: [...nav.list.cursors, event.cursor] } };
    case "open": {
      const list = { ...nav.list, selectedRunId: event.runId };
      return { list, detail: event.runId, back: [...nav.back, list] };
    }
    case "back": {
      const previous = nav.back.at(-1);
      return previous ? { list: previous, back: nav.back.slice(0, -1) } : nav;
    }
    case "project":
      return openHistory(event.projectId);
  }
}
