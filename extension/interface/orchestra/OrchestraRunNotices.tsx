import type { EnvironmentId } from "@t3tools/contracts";
import { UsersIcon } from "lucide-react";
import { TimelineSystemDivider } from "~/components/chat/TimelineSystemDivider";
import { noticesOf } from "./logic";
import { useThreadOrchestration } from "./state";
import { useThreadRun } from "./useThreadRun";

export function OrchestraRunNotices(props: {
  environmentId: EnvironmentId;
  threadId: string;
  snapshot?: Parameters<typeof noticesOf>[1];
  onAnswer?: () => void;
}) {
  const [stored] = useThreadOrchestration(props.environmentId, props.threadId);
  const { detail } = useThreadRun(props.environmentId, props.threadId, stored ?? null);
  if (detail === null) return null;
  const notices = noticesOf(detail, props.snapshot ?? null);
  if (notices.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 px-3 py-1">
      {notices.map((notice) => (
        <TimelineSystemDivider
          key={notice.key}
          label={notice.label}
          icon={UsersIcon}
          tone={notice.tone === "stopped" ? "danger" : "neutral"}
          detail={notice.detail === "" ? null : notice.detail}
          actionLabel={notice.tone === "waiting" ? "Answer" : undefined}
          onAction={notice.tone === "waiting" ? props.onAnswer : undefined}
        />
      ))}
    </div>
  );
}
