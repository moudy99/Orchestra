import {
  derivePendingThreadRequests,
  type ThreadPendingApproval,
} from "@t3tools/client-runtime/state/thread-requests";
import { ThreadId, type EnvironmentId, type ProviderApprovalDecision } from "@t3tools/contracts";
import { ShieldAlertIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { toastManager } from "~/components/ui/toast";
import { useQuietThreadProjection } from "~/state/entities";
import { threadEnvironment } from "~/state/threads";
import { useOrchestrationCommand } from "~/state/use-orchestration-command";

const asks: Readonly<Record<string, string>> = {
  command: "run a command",
  "file-read": "read a file",
  "file-change": "change a file",
  "mcp-elicitation": "use a tool",
  permission: "get a permission",
};

function plain(approval: ThreadPendingApproval) {
  if (approval.pushHooks || approval.fullAccessOverride) return false;
  const options = approval.options ?? [];
  if (options.some((option) => option.warning)) return false;
  const offered = (decision: string) => options.some((option) => option.decision === decision);
  return options.length === 0 || (offered("accept") && offered("decline"));
}

export function AgentApproval(props: {
  environmentId: EnvironmentId;
  thread: string;
  label: string;
  onOpen: (thread: string) => void;
  fallback: ReactNode;
}) {
  const ref = useMemo(
    () => ({ environmentId: props.environmentId, threadId: ThreadId.make(props.thread) }),
    [props.environmentId, props.thread],
  );
  const structure = useQuietThreadProjection(ref);
  const respond = useOrchestrationCommand(threadEnvironment.respondToApproval, {
    reportFailure: false,
  });
  const [sent, setSent] = useState<string | null>(null);
  const approval = structure
    ? derivePendingThreadRequests(structure.projection).approvals.find(
        (item) => item.responseCapability === "live",
      )
    : undefined;
  if (approval === undefined || !plain(approval)) return <>{props.fallback}</>;
  const busy = sent === approval.requestId;
  const answer = async (decision: ProviderApprovalDecision) => {
    setSent(approval.requestId);
    const result = await respond({
      environmentId: props.environmentId,
      input: { threadId: ref.threadId, requestId: approval.requestId, decision },
    });
    if (result._tag !== "Failure") return;
    setSent(null);
    toastManager.add({ type: "error", title: "The answer did not reach the agent" });
  };
  const who = props.label.replace(/ needs your approval$/, "");
  const what = approval.detail ?? approval.reason ?? "";
  return (
    <div className="my-1 flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs">
      <ShieldAlertIcon aria-hidden className="size-3.5 shrink-0 text-amber-600" />
      <span className="font-medium">
        {who} asks to {asks[approval.requestKind] ?? "continue"}
      </span>
      {what ? (
        <code className="min-w-0 flex-1 truncate text-muted-foreground" title={what}>
          {what}
        </code>
      ) : (
        <span className="flex-1" />
      )}
      <Button size="xs" disabled={busy} onClick={() => void answer("accept")}>
        Approve
      </Button>
      <Button size="xs" variant="outline" disabled={busy} onClick={() => void answer("decline")}>
        Decline
      </Button>
      <Button size="xs" variant="ghost" onClick={() => props.onOpen(props.thread)}>
        Open thread
      </Button>
    </div>
  );
}
