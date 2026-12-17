import { use } from "react";
import { TimelineRowCtx, type TimelineRow } from "~/components/chat/timelineRowContext";
import { AgentAvatar } from "./AgentLineup";
import { orchestraAgentTitle } from "./logic";
import { OrchestraLogo } from "./OrchestraLogo";
import { useSharedRunIndex } from "./state";

export function OrchestraAgentDivider(props: { row: TimelineRow }) {
  const ctx = use(TimelineRowCtx);
  const runs = useSharedRunIndex();
  const { row } = props;
  if (row.kind !== "event") return null;
  const threadId = ctx.threadRef?.threadId;
  const conducted = threadId !== undefined && runs.some((run) => run.thread === threadId);
  const titles = (row.subagents ?? [row.projectedItem])
    .map(({ item }) => (item.type === "subagent" ? orchestraAgentTitle(item, conducted) : null))
    .filter((title) => title !== null);
  return titles.map((title, index) => <AgentDivider key={index + title} title={title} />);
}

function AgentDivider(props: { title: string }) {
  const agent = props.title.split(" · ")[0] ?? props.title;
  return (
    <div className="flex min-w-0 items-center gap-2 py-2 text-2xs text-muted-foreground">
      <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
      <span className="flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1 font-medium">
        <OrchestraLogo className="size-3.5 shrink-0" />
        <AgentAvatar name={agent} className="size-4 text-[8px]" />
        <span className="truncate">{props.title}</span>
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
    </div>
  );
}
