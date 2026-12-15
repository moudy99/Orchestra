import type { EnvironmentId } from "@t3tools/contracts";
import { UsersIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { TimelineSystemDivider } from "~/components/chat/TimelineSystemDivider";
import { findOrchestration, noticesOf } from "./logic";
import { ModelBadge } from "./ModelBadge";
import { OrchestraWindow } from "./OrchestraWindow";
import { useLibrary, useThreadOrchestration } from "./state";
import { useAutoApproval, useThreadRun } from "./useThreadRun";

export function OrchestraRunNotices(props: {
  environmentId: EnvironmentId;
  threadId: string | null;
  runtimeMode: string;
}) {
  const [stored, setStored] = useThreadOrchestration(props.environmentId, props.threadId);
  const library = useLibrary(null);
  const [open, setOpen] = useState(false);
  const { run, detail } = useThreadRun(props.environmentId, props.threadId, stored);
  const onApproved = useCallback(
    (mode: string) =>
      setStored((current) => (current === null ? null : { ...current, approved: mode })),
    [setStored],
  );
  useAutoApproval(props.environmentId, detail, props.runtimeMode, stored, onApproved);
  if (detail === null || stored === null) return null;
  const orchestration = findOrchestration(library.snapshot, stored.orchestration);
  const notices = noticesOf(detail, orchestration, stored.approved, stored.models);
  if (notices.length === 0) return null;
  return (
    <div className="flex flex-col px-3">
      {notices.map((notice) => (
        <TimelineSystemDivider
          key={notice.key}
          label={notice.label}
          icon={UsersIcon}
          {...(notice.tone === "stopped" ? { tone: "danger" as const } : {})}
          detail={
            notice.model ? (
              <ModelBadge environmentId={props.environmentId} model={notice.model} />
            ) : (
              notice.detail || null
            )
          }
          {...(notice.tone === "waiting"
            ? { actionLabel: "Answer", onAction: () => setOpen(true) }
            : {})}
        />
      ))}
      <OrchestraWindow
        open={open}
        onOpenChange={setOpen}
        environmentId={props.environmentId}
        snapshot={library.snapshot}
        tab="runs"
        thread={run === null ? null : { runId: run.runId }}
      />
    </div>
  );
}
